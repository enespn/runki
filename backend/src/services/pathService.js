const { sequelize, Path } = require("../models");
const AppError = require("../utils/AppError");
const { haversineDistance } = require("../utils/geo");
const geocodeService = require("./geocodeService");
const { lockUser } = require("../utils/dbLock");

const MAX_PATHS_PER_USER = 100;
const MAX_PATHS_LISTED = 500; // hard cap on GET /api/paths (quota is lower; guards legacy data)

const pathLimitReached = () =>
  new AppError(`You can have at most ${MAX_PATHS_PER_USER} routes. Delete one to create a new one.`, 409, "PATH_LIMIT");

const notFound = () => new AppError("Path not found.", 404);

exports.listByUser = (userId) =>
  Path.findAll({ where: { user_id: userId }, order: [["created_at", "DESC"]], limit: MAX_PATHS_LISTED });

// Returns the path only if it belongs to the user; otherwise 404.
exports.getOwned = async (userId, id) => {
  const path = await Path.findOne({ where: { id, user_id: userId } });
  if (!path) throw notFound();
  return path;
};

// total_distance is computed server-side, in meters.
// Best effort: geocoder failures/timeouts must never fail path creation.
const labelFor = async (given, lat, lng) => {
  if (given) return given;
  try {
    const place = await geocodeService.reverse(lat, lng, { maxWaitMs: 3500 });
    return place ? place.name.slice(0, 120) : null;
  } catch (err) {
    return null;
  }
};

exports.create = async (userId, data) => {
  const { name, start_lat, start_lng, end_lat, end_lng } = data;
  // Cheap early check (no geocoder traffic for users at the limit); re-checked under lock below.
  if ((await Path.count({ where: { user_id: userId } })) >= MAX_PATHS_PER_USER) throw pathLimitReached();
  const [start_label, end_label] = await Promise.all([
    labelFor(data.start_label, start_lat, start_lng),
    labelFor(data.end_label, end_lat, end_lng),
  ]);
  const total = haversineDistance(
    { lat: start_lat, lng: start_lng },
    { lat: end_lat, lng: end_lng }
  );
  return sequelize.transaction(async (transaction) => {
    await lockUser(userId, transaction);
    if ((await Path.count({ where: { user_id: userId }, transaction })) >= MAX_PATHS_PER_USER) throw pathLimitReached();
    return Path.create(
      {
        user_id: userId,
        name,
        start_label,
        end_label,
        start_lat,
        start_lng,
        end_lat,
        end_lng,
        current_lat: start_lat,
        current_lng: start_lng,
        completed_distance: 0,
        total_distance: total,
        completed: false,
      },
      { transaction }
    );
  });
};

exports.rename = async (userId, id, name) => {
  const path = await exports.getOwned(userId, id);
  return path.update({ name });
};

exports.remove = async (userId, id) => {
  const deleted = await Path.destroy({ where: { id, user_id: userId } });
  if (!deleted) throw notFound();
  return { id };
};
