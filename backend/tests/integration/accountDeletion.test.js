// Web account deletion, 14-day grace purge, /health and the public pages, over HTTP against the test database.
require("dotenv").config();
process.env.NODE_ENV = "test";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const app = require("../../src/app");
const mailService = require("../../src/services/mailService");
const userService = require("../../src/services/userService");
const background = require("../../src/utils/background");
const { sequelize, User, Path, Run, EmailCode, RefreshToken } = require("../../src/models");

let server;
let base;
const ids = [];
const mails = [];
const lastCode = (to) => [...mails].reverse().find((m) => m.to === to && m.purpose === "delete_account")?.code;

const post = async (path, body) => {
  const res = await fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  await background.idle();
  return { status: res.status, json: await res.json() };
};

const makeUser = async (extra = {}) => {
  const email = `del_${crypto.randomUUID()}@test.invalid`;
  const u = await User.create({ email, name: "D", google_sub: `sub_${crypto.randomUUID()}`, email_verified: true, ...extra });
  ids.push(u.id);
  return u;
};

test.before(async () => {
  mailService.setSender(async (m) => {
    mails.push({ to: m.to, purpose: m.purpose, code: m.code });
  });
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  try {
    await User.destroy({ where: { id: ids } });
  } finally {
    mailService.setSender(null);
    await new Promise((r) => server.close(r));
    await sequelize.close();
  }
});

test("request: always 200; only active accounts get a delete_account code", async () => {
  const u = await makeUser();
  const gone = await makeUser({ deactivated_at: new Date() });
  assert.deepEqual((await post("/api/account-deletion/request", { email: u.email })).json, { success: true, data: null });
  assert.equal((await post("/api/account-deletion/request", { email: `nobody_${crypto.randomUUID()}@test.invalid` })).status, 200);
  assert.equal((await post("/api/account-deletion/request", { email: gone.email })).status, 200);
  assert.match(lastCode(u.email), /^\d{6}$/);
  assert.equal(lastCode(gone.email), undefined);
  assert.equal((await post("/api/account-deletion/request", { email: "not-an-email" })).status, 400);
});

test("confirm: wrong code -> 400, 5th wrong -> 429; right code deactivates, revokes sessions, schedules deletion", async () => {
  const u = await makeUser();
  await RefreshToken.create({ user_id: u.id, token_hash: crypto.randomBytes(32).toString("hex"), expires_at: new Date(Date.now() + 1e8) });
  await post("/api/account-deletion/request", { email: u.email });
  const code = lastCode(u.email);
  const wrong = code === "000000" ? "111111" : "000000";

  const bad = await post("/api/account-deletion/confirm", { email: u.email, code: wrong });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.code, "INVALID_CODE");

  const ok = await post("/api/account-deletion/confirm", { email: u.email, code });
  assert.equal(ok.status, 200);
  const at = new Date(ok.json.data.deletion_scheduled_at).getTime();
  assert.ok(Math.abs(at - (Date.now() + 14 * 86400000)) < 60000);
  assert.ok((await User.findByPk(u.id)).deactivated_at);
  assert.equal(await RefreshToken.count({ where: { user_id: u.id, revoked_at: null } }), 0);
  // single use / account now inactive
  assert.equal((await post("/api/account-deletion/confirm", { email: u.email, code })).json.code, "INVALID_CODE");

  const v = await makeUser();
  await post("/api/account-deletion/request", { email: v.email });
  const real = lastCode(v.email);
  const w = real === "000000" ? "111111" : "000000";
  for (let i = 0; i < 4; i += 1) assert.equal((await post("/api/account-deletion/confirm", { email: v.email, code: w })).status, 400);
  const fifth = await post("/api/account-deletion/confirm", { email: v.email, code: w });
  assert.equal(fifth.status, 429);
  assert.equal(fifth.json.code, "TOO_MANY_ATTEMPTS");
  assert.equal((await post("/api/account-deletion/confirm", { email: v.email, code: real })).status, 429);
  assert.equal((await User.findByPk(v.id)).deactivated_at, null);
});

test("request is limited to 3 codes per hour per account", async () => {
  const u = await makeUser();
  for (let i = 0; i < 4; i += 1) await post("/api/account-deletion/request", { email: u.email });
  assert.equal(await EmailCode.count({ where: { user_id: u.id, purpose: "delete_account" } }), 3);
});

test("purgeDeactivated deletes users past the grace period with all their data; others stay", async () => {
  const old = await makeUser({ deactivated_at: new Date(Date.now() - 15 * 86400000) });
  const recent = await makeUser({ deactivated_at: new Date(Date.now() - 13 * 86400000) });
  const active = await makeUser();
  const p = await Path.create({
    user_id: old.id, name: "P", start_lat: 0, start_lng: 0, end_lat: 0, end_lng: 1, current_lat: 0, current_lng: 0, total_distance: 1e5,
  });
  await Run.create({ user_id: old.id, path_id: p.id, distance: 1000, duration: 300, started_at: new Date(), ended_at: new Date() });
  await RefreshToken.create({ user_id: old.id, token_hash: crypto.randomBytes(32).toString("hex"), expires_at: new Date(Date.now() + 1e8) });
  await EmailCode.create({ user_id: old.id, purpose: "delete_account", code_hash: "a".repeat(64), expires_at: new Date() });

  await userService.purgeDeactivated();
  assert.equal(await User.count({ where: { id: old.id } }), 0);
  assert.equal(await Path.count({ where: { user_id: old.id } }), 0);
  assert.equal(await Run.count({ where: { user_id: old.id } }), 0);
  assert.equal(await RefreshToken.count({ where: { user_id: old.id } }), 0);
  assert.equal(await EmailCode.count({ where: { user_id: old.id } }), 0);
  assert.equal(await User.count({ where: { id: [recent.id, active.id] } }), 2);
  // e-mail is free again
  await User.create({ email: old.email, name: "again", email_verified: false });
  await User.destroy({ where: { email: old.email } });
});

test("GET /health is 200 with a DB; pages are served with their own CSP", async () => {
  const h = await fetch(base + "/health");
  assert.equal(h.status, 200);
  assert.equal((await h.json()).data.status, "ok");

  const page = await fetch(base + "/account-deletion");
  const html = await page.text();
  const csp = page.headers.get("content-security-policy");
  const nonce = /nonce-([^']+)'/.exec(csp)[1];
  assert.equal(page.status, 200);
  assert.ok(html.includes(`<script nonce="${nonce}">`));
  assert.ok(html.includes("Runki") && !html.includes("{{"));

  for (const path of ["/privacy", "/privacy/tr", "/legal/style.css"]) assert.equal((await fetch(base + path)).status, 200);
  const priv = await fetch(base + "/privacy");
  assert.ok(!priv.headers.get("content-security-policy").includes("nonce-"));
  assert.ok(!priv.headers.get("content-security-policy").includes("script-src 'unsafe-inline'"));
});
