// Real-DB tests. Skipped when the database is unreachable.
// When run on the host (not in the container), .env's DB_HOST=db is redirected to localhost.
require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { sequelize, User, Path, Run } = require("../../src/models");
const runService = require("../../src/services/runService");

const userId = crypto.randomUUID();
let pathRow;
let skip = false;

const newPath = (total = 100000) =>
  Path.create({
    user_id: userId,
    name: "t",
    start_lat: 0,
    start_lng: 0,
    end_lat: 0,
    end_lng: 1,
    current_lat: 0,
    current_lng: 0,
    total_distance: total,
    completed_distance: 0,
    completed: false,
  });

// Every call gets its own non-overlapping 30-minute window (runs of one user may not overlap in time).
let slot = 0;
const window = () => {
  slot += 1;
  const start = Date.now() - slot * 3600000 - 3600000;
  return { started_at: new Date(start), ended_at: new Date(start + 1800000) };
};
const runData = (extra = {}) => ({
  distance: 1000,
  duration: 400,
  ...window(),
  ...extra,
});

test.before(async () => {
  try {
    await sequelize.authenticate();
    await User.create({ id: userId, google_sub: `sub_${userId}`, name: "T", email: `${userId}@test.invalid` });
    pathRow = await newPath();
  } catch (e) {
    skip = e.message || String(e);
    console.warn(`DB unavailable, skipping runService tests: ${skip}`);
  }
});

test.after(async () => {
  try {
    if (!skip) await User.destroy({ where: { id: userId } }); // cascades paths/runs
  } finally {
    await sequelize.close();
  }
});

test("same client_id twice: single run, progress added once", async (t) => {
  if (skip) return t.skip(skip);
  const client_id = crypto.randomUUID();
  const a = await runService.submit(userId, pathRow.id, runData({ client_id }));
  const b = await runService.submit(userId, pathRow.id, runData({ client_id }));
  assert.equal(a.created, true);
  assert.equal(b.created, false);
  assert.equal(a.run.id, b.run.id);
  assert.equal(b.path.completed_distance, 1000);
  assert.equal(await Run.count({ where: { user_id: userId, client_id } }), 1);
});

test("concurrent identical requests: single run", async (t) => {
  if (skip) return t.skip(skip);
  const before = (await Path.findByPk(pathRow.id)).completed_distance;
  const client_id = crypto.randomUUID();
  const results = await Promise.all([
    runService.submit(userId, pathRow.id, runData({ client_id })),
    runService.submit(userId, pathRow.id, runData({ client_id })),
  ]);
  assert.equal(results.filter((r) => r.created).length, 1);
  assert.equal(results[0].run.id, results[1].run.id);
  assert.equal(await Run.count({ where: { user_id: userId, client_id } }), 1);
  assert.equal((await Path.findByPk(pathRow.id)).completed_distance, before + 1000);
});

test("runs without client_id are not deduplicated", async (t) => {
  if (skip) return t.skip(skip);
  const a = await runService.submit(userId, pathRow.id, runData());
  const b = await runService.submit(userId, pathRow.id, runData());
  assert.notEqual(a.run.id, b.run.id);
  assert.equal(a.created && b.created, true);
});

test("retry of a run on an already completed path returns 200-style result, new run gets 409", async (t) => {
  if (skip) return t.skip(skip);
  const p = await newPath(1500);
  const client_id = crypto.randomUUID();
  const first = await runService.submit(userId, p.id, runData({ client_id, distance: 2000 }));
  assert.equal(first.path.completed, true);
  assert.equal(first.path.completed_distance, 1500);
  const again = await runService.submit(userId, p.id, runData({ client_id, distance: 2000 }));
  assert.equal(again.created, false);
  assert.equal(again.path.completed, true);
  await assert.rejects(() => runService.submit(userId, p.id, runData()), { statusCode: 409 });
});

test("overlapping runs of the same user are rejected (409 RUN_OVERLAP), also across paths; touching is fine", async (t) => {
  if (skip) return t.skip(skip);
  const p1 = await newPath();
  const p2 = await newPath();
  const base = runData();
  await runService.submit(userId, p1.id, base);
  const shifted = { started_at: new Date(base.started_at.getTime() + 600000), ended_at: new Date(base.ended_at.getTime() + 600000) };
  await assert.rejects(() => runService.submit(userId, p2.id, runData(shifted)), { statusCode: 409, code: "RUN_OVERLAP" });
  await assert.rejects(() => runService.submit(userId, p1.id, runData({ ...base })), { statusCode: 409, code: "RUN_OVERLAP" });
  const touching = { started_at: base.ended_at, ended_at: new Date(base.ended_at.getTime() + 600000) };
  assert.equal((await runService.submit(userId, p2.id, runData(touching))).created, true);
  // concurrent identical windows on two paths: exactly one wins
  const w = runData();
  const results = await Promise.allSettled([runService.submit(userId, p1.id, { ...w }), runService.submit(userId, p2.id, { ...w })]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  // an idempotent retry (same client_id, same window) is still answered normally
  const client_id = crypto.randomUUID();
  const first = await runService.submit(userId, p1.id, runData({ client_id }));
  const retry = await runService.submit(userId, p1.id, { ...first.run.toJSON(), client_id, distance: first.run.distance });
  assert.equal(retry.created, false);
});

test("route quota: 101st route is refused with 409 PATH_LIMIT; lists are capped", async (t) => {
  if (skip) return t.skip(skip);
  const pathService = require("../../src/services/pathService");
  const other = crypto.randomUUID();
  await User.create({ id: other, google_sub: `sub_${other}`, name: "Q", email: `${other}@test.invalid` });
  try {
    const input = { name: "q", start_lat: 0, start_lng: 0, end_lat: 0, end_lng: 1, start_label: "A", end_label: "B" };
    await Path.bulkCreate(
      Array.from({ length: 100 }, () => ({
        user_id: other, name: "q", start_lat: 0, start_lng: 0, end_lat: 0, end_lng: 1, current_lat: 0, current_lng: 0,
        total_distance: 1000, completed_distance: 0, completed: false,
      }))
    );
    await assert.rejects(() => pathService.create(other, input), { statusCode: 409, code: "PATH_LIMIT" });
    assert.equal((await pathService.listByUser(other)).length, 100);
  } finally {
    await User.destroy({ where: { id: other } });
  }
});
