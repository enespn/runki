const { UniqueConstraintError, Op } = require("sequelize");
const { sequelize, Path, Run } = require("../models");
const AppError = require("../utils/AppError");
const { interpolateGreatCircle } = require("../utils/geo");
const { lockUser } = require("../utils/dbLock");
const pathService = require("./pathService");

// Newest MAX_RUNS_PER_PATH_LIST runs only (same response shape; older ones are available via /api/runs paging).
const MAX_RUNS_PER_PATH_LIST = 500;

exports.listByPath = async (userId, pathId) => {
  await pathService.getOwned(userId, pathId);
  return Run.findAll({
    where: { path_id: pathId, user_id: userId },
    order: [["started_at", "DESC"]],
    limit: MAX_RUNS_PER_PATH_LIST,
  });
};

const findByClientId = async (userId, clientId, pathId, transaction) => {
  const run = await Run.findOne({ where: { user_id: userId, client_id: clientId }, transaction });
  if (run && run.path_id !== Number(pathId)) {
    throw new AppError("client_id was already used for a different path.", 409);
  }
  return run;
};

const loadPath = (userId, pathId) => pathService.getOwned(userId, pathId);

// Records a run and advances the path progress atomically (row lock on the path).
// Idempotent on (user, client_id): a repeated client_id returns the existing run
// with created=false and does not advance progress again (even if the path is completed).
const submitOnce = (userId, pathId, data) =>
  sequelize.transaction(async (transaction) => {
    // Serialize all submissions of one user (runs on different paths must not overlap in time either).
    // Lock order is always: user advisory lock -> path row.
    await lockUser(userId, transaction);
    const path = await Path.findOne({
      where: { id: pathId, user_id: userId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!path) throw new AppError("Path not found.", 404);

    if (data.client_id) {
      const existing = await findByClientId(userId, data.client_id, path.id, transaction);
      if (existing) return { run: existing, path, created: false };
    }
    if (path.completed) throw new AppError("Path is already completed.", 409);

    // A user cannot run two things at once: [started_at, ended_at] must not overlap any of their runs
    // (touching end/start is fine).
    const overlapping = await Run.count({
      where: { user_id: userId, started_at: { [Op.lt]: data.ended_at }, ended_at: { [Op.gt]: data.started_at } },
      transaction,
    });
    if (overlapping) throw new AppError("This run overlaps in time with another of your runs.", 409, "RUN_OVERLAP");

    const run = await Run.create(
      {
        path_id: path.id,
        user_id: userId,
        client_id: data.client_id || null,
        distance: data.distance, // actual distance, not clamped
        duration: data.duration, // active time (pauses excluded)
        started_at: data.started_at,
        ended_at: data.ended_at,
      },
      { transaction }
    );

    const completedDistance = Math.min(path.total_distance, path.completed_distance + data.distance);
    const done = completedDistance >= path.total_distance;
    const pos = interpolateGreatCircle(
      { lat: path.start_lat, lng: path.start_lng },
      { lat: path.end_lat, lng: path.end_lng },
      completedDistance / path.total_distance
    );

    path.completed_distance = completedDistance;
    path.current_lat = pos.lat;
    path.current_lng = pos.lng;
    if (done) {
      path.completed = true;
      path.completed_at = new Date();
    }
    await path.save({ transaction });

    return { run, path, created: true };
  });

exports.submit = async (userId, pathId, data) => {
  try {
    return await submitOnce(userId, pathId, data);
  } catch (err) {
    // Safety net: unique (user_id, client_id) violation => return the existing record.
    if (err instanceof UniqueConstraintError && data.client_id) {
      const run = await findByClientId(userId, data.client_id, pathId);
      if (run) return { run, path: await loadPath(userId, pathId), created: false };
    }
    throw err;
  }
};

// Cross-path run history, newest first. Keyset pagination on (started_at DESC, id DESC).
// `before` = { at: Date, id: number|null } parsed by the validator.
exports.listHistory = async (userId, { limit, before }) => {
  const where = { user_id: userId };
  if (before) {
    where[Op.or] = before.id
      ? [{ started_at: { [Op.lt]: before.at } }, { started_at: before.at, id: { [Op.lt]: before.id } }]
      : [{ started_at: { [Op.lt]: before.at } }];
  }
  const rows = await Run.findAll({
    where,
    include: [{ model: Path, attributes: ["name", "end_label"], required: true }],
    order: [
      ["started_at", "DESC"],
      ["id", "DESC"],
    ],
    limit: limit + 1,
  });
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];
  return {
    items,
    next_cursor: hasMore ? `${last.started_at.toISOString()}|${last.id}` : null,
  };
};
