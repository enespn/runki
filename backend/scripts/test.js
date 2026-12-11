// `npm test`: forces NODE_ENV=test, creates the runki_test database if missing,
// runs migrations on it, then runs the test suite. Never touches the dev database.
process.env.NODE_ENV = "test";
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { Client } = require("pg");
const { resolveDbEnv } = require("../src/config/dbEnv");

const run = (cmd, args, shell = false) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", env: process.env, shell });
  if (r.status !== 0) process.exit(r.status || 1);
};

(async () => {
  const d = resolveDbEnv();
  if (!/^[a-z0-9_]+$/i.test(d.name)) throw new Error("Invalid test database name.");
  const admin = new Client({ host: d.host, port: d.port, user: d.user, password: d.password, database: "postgres" });
  await admin.connect();
  const { rowCount } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [d.name]);
  if (!rowCount) {
    await admin.query(`CREATE DATABASE "${d.name}"`);
    console.log(`Created test database ${d.name}.`);
  }
  await admin.end();

  run("npx", ["sequelize-cli", "db:migrate", "--env", "test"], process.platform === "win32");
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".test.js")) files.push(p);
    }
  };
  walk(path.join(__dirname, "..", "tests"));
  run(process.execPath, ["--test", ...files]);
})().catch((e) => {
  console.error(`Test setup failed: ${e.message}`);
  process.exit(1);
});
