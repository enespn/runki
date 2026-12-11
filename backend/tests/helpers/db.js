// Shared setup for real-DB tests. npm test (scripts/test.js) sets NODE_ENV=test => runki_test database.
require("dotenv").config();
const crypto = require("node:crypto");
const { sequelize, User, Path, Run } = require("../../src/models");

const DAY = 86400000;

const createUser = async () => {
  const id = crypto.randomUUID();
  await User.create({ id, google_sub: `sub_${id}`, name: "T", email: `${id}@test.invalid` });
  return id;
};

const createPath = (userId, extra = {}) =>
  Path.create({
    user_id: userId, name: "P", end_label: "End", start_lat: 0, start_lng: 0, end_lat: 0, end_lng: 1,
    current_lat: 0, current_lng: 0, total_distance: 1e6, completed_distance: 0, completed: false, ...extra,
  });

// Inserts directly (bypasses submit validation) so tests can place runs at arbitrary times.
const createRun = (userId, pathId, startedAt, { distance = 5000, duration = 1500 } = {}) =>
  Run.create({
    user_id: userId, path_id: pathId, distance, duration,
    started_at: startedAt, ended_at: new Date(startedAt.getTime() + duration * 1000),
  });

module.exports = { sequelize, User, Path, Run, DAY, createUser, createPath, createRun };
