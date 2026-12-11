// POST /internal/purge-deactivated: secret-protected cron endpoint.
require("dotenv").config();
process.env.NODE_ENV = "test";
process.env.CRON_SECRET = "test-cron-secret-0123456789";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const app = require("../../src/app");
const { sequelize, User } = require("../../src/models");

let server;
let base;
const ids = [];

const call = async (headers = {}) => {
  const res = await fetch(base + "/internal/purge-deactivated", { method: "POST", headers });
  return { status: res.status, json: await res.json() };
};
const mk = async (extra) => {
  const u = await User.create({ email: `purge_${crypto.randomUUID()}@test.invalid`, name: "P", google_sub: `sub_${crypto.randomUUID()}`, email_verified: true, ...extra });
  ids.push(u.id);
  return u;
};

test.before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => {
  try {
    await User.destroy({ where: { id: ids } });
  } finally {
    await new Promise((r) => server.close(r));
    await sequelize.close();
  }
});

test("rejects missing or wrong secret with 401", async () => {
  assert.equal((await call()).status, 401);
  assert.equal((await call({ authorization: "Bearer wrong" })).status, 401);
  assert.equal((await call({ authorization: "test-cron-secret-0123456789" })).status, 401);
});

test("valid secret purges only accounts past the grace period", async () => {
  const old = await mk({ deactivated_at: new Date(Date.now() - 30 * 86400000) });
  const recent = await mk({ deactivated_at: new Date() });
  const active = await mk();
  const r = await call({ authorization: "Bearer test-cron-secret-0123456789" });
  assert.equal(r.status, 200);
  assert.equal(r.json.success, true);
  assert.ok(r.json.data.purged >= 1);
  assert.equal(await User.findByPk(old.id), null);
  assert.ok(await User.findByPk(recent.id));
  assert.ok(await User.findByPk(active.id));
});
