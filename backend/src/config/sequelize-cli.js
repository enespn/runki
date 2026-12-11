// Config for sequelize-cli (migrations). Uses the same env resolution as the app
// (NODE_ENV=test => runki_test database).
require("dotenv").config();
const { resolveDbEnv, SSL_OPTIONS } = require("./dbEnv");

const d = resolveDbEnv();
const cfg = {
  username: d.user,
  password: d.password,
  database: d.name,
  host: d.host,
  port: d.port,
  dialect: "postgres",
  ...(d.ssl ? { dialectOptions: { ssl: SSL_OPTIONS } } : {}),
};

module.exports = { development: cfg, production: cfg, test: cfg };
