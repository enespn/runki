// Resolves DB connection settings from process.env (dotenv must already be loaded).
// NODE_ENV=test => ALWAYS the separate test database (TEST_DB_NAME, default runki_test), never the dev DB.
const fs = require("fs");

// DB_SSL=true => TLS with certificate verification (managed Postgres such as Neon). Default off.
const SSL_OPTIONS = { require: true, rejectUnauthorized: true };

const DEFAULT_TEST_DB = "runki_test";

const resolveDbEnv = (env = process.env) => {
  const isTest = env.NODE_ENV === "test";
  let host = env.DB_HOST;
  // On the host machine (not inside a container) the compose service name "db" is unreachable.
  if (isTest && host === "db" && !fs.existsSync("/.dockerenv")) host = "localhost";
  const name = isTest ? env.TEST_DB_NAME || DEFAULT_TEST_DB : env.DB_NAME;
  if (isTest && name === env.DB_NAME) {
    throw new Error("TEST_DB_NAME must differ from DB_NAME: refusing to run tests against the dev database.");
  }
  const ssl = env.DB_SSL === "true";
  return { host, port: Number(env.DB_PORT), name, user: env.DB_USER, password: env.DB_PASSWORD, ssl, isTest };
};

module.exports = { resolveDbEnv, SSL_OPTIONS, DEFAULT_TEST_DB };
