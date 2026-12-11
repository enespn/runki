// End-to-end auth tests over HTTP against the test database, with Google verification mocked.
require("dotenv").config();
process.env.NODE_ENV = "test";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const config = require("../../src/config/env");
const app = require("../../src/app");
const authService = require("../../src/services/authService");
const { sequelize, User, Path, Run, RefreshToken } = require("../../src/models");

let server;
let base;
const subs = [];

const profile = (over = {}) => {
  const sub = `g_${crypto.randomUUID()}`;
  subs.push(sub);
  return { sub, email: `${sub}@test.invalid`, email_verified: true, name: "Test User", picture: "http://x/y.png", ...over };
};

// Mock verifier: the id_token string is a key into `tokens`.
const tokens = new Map();
const mockToken = (p) => {
  const t = `idtok_${crypto.randomUUID()}`;
  tokens.set(t, p);
  return t;
};

const call = async (method, path, { body, token } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
};

const login = async (p = profile()) => {
  const r = await call("POST", "/api/auth/google", { body: { id_token: mockToken(p) } });
  assert.equal(r.status, 200);
  return { ...r.json.data, profile: p };
};

test.before(async () => {
  authService.setConfiguredCheck(() => true);
  authService.setGoogleVerifier(async (t) => {
    if (!tokens.has(t)) throw new Error("bad token");
    return tokens.get(t);
  });
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  try {
    await User.destroy({ where: { google_sub: subs } });
  } finally {
    await new Promise((r) => server.close(r));
    await sequelize.close();
  }
});

test("test database is not the dev database", () => {
  assert.equal(sequelize.config.database, process.env.TEST_DB_NAME || "runki_test");
});

test("google login: new user then existing user", async () => {
  const p = profile();
  const first = await call("POST", "/api/auth/google", { body: { id_token: mockToken(p) } });
  assert.equal(first.status, 200);
  assert.equal(first.json.success, true);
  const d = first.json.data;
  assert.equal(d.is_new_user, true);
  assert.equal(d.expires_in, config.auth.accessTtlSeconds);
  assert.deepEqual(Object.keys(d.user).sort(), ["avatar_url", "created_at", "email", "id", "name"]);
  assert.equal(d.user.email, p.email);

  const second = await call("POST", "/api/auth/google", { body: { id_token: mockToken({ ...p, name: "Renamed" }) } });
  assert.equal(second.status, 200);
  assert.equal(second.json.data.is_new_user, false);
  assert.equal(second.json.data.user.id, d.user.id);
  assert.equal(second.json.data.user.name, "Renamed");
  assert.equal(await User.count({ where: { google_sub: p.sub } }), 1);
});

test("google login: stores only the refresh token hash", async () => {
  const s = await login();
  assert.equal(await RefreshToken.count({ where: { token_hash: s.refresh_token } }), 0);
  const row = await RefreshToken.findOne({ where: { user_id: s.user.id } });
  assert.match(row.token_hash, /^[0-9a-f]{64}$/);
});

test("google login: invalid, missing token -> 401; unverified e-mail -> 403; not configured -> 503", async () => {
  const bad = await call("POST", "/api/auth/google", { body: { id_token: "nope" } });
  assert.equal(bad.status, 401);
  assert.equal(bad.json.message, "Invalid Google token.");
  assert.equal((await call("POST", "/api/auth/google", { body: {} })).status, 401);
  assert.equal((await call("POST", "/api/auth/google", { body: { id_token: 5 } })).status, 401);

  const unverified = await call("POST", "/api/auth/google", {
    body: { id_token: mockToken(profile({ email_verified: false })) },
  });
  assert.equal(unverified.status, 403);

  authService.setConfiguredCheck(() => false);
  try {
    const r = await call("POST", "/api/auth/google", { body: { id_token: "x" } });
    assert.equal(r.status, 503);
    assert.equal(r.json.message, "Google sign-in is not configured.");
  } finally {
    authService.setConfiguredCheck(() => true);
  }
});

test("refresh rotates the token; old token is rejected", async () => {
  const s = await login();
  const r = await call("POST", "/api/auth/refresh", { body: { refresh_token: s.refresh_token } });
  assert.equal(r.status, 200);
  assert.notEqual(r.json.data.refresh_token, s.refresh_token);
  assert.equal(r.json.data.user.id, s.user.id);
  assert.ok(r.json.data.access_token);
  const again = await call("POST", "/api/auth/refresh", { body: { refresh_token: r.json.data.refresh_token } });
  assert.equal(again.status, 200);

  const bad = await call("POST", "/api/auth/refresh", { body: { refresh_token: "garbage" } });
  assert.equal(bad.status, 401);
  assert.equal((await call("POST", "/api/auth/refresh", { body: {} })).status, 401);
});

test("reuse of a rotated refresh token revokes all of the user's tokens", async () => {
  const s = await login();
  const second = await login(s.profile); // second device, same user
  const rotated = await call("POST", "/api/auth/refresh", { body: { refresh_token: s.refresh_token } });
  assert.equal(rotated.status, 200);

  const reuse = await call("POST", "/api/auth/refresh", { body: { refresh_token: s.refresh_token } });
  assert.equal(reuse.status, 401);

  for (const t of [rotated.json.data.refresh_token, second.refresh_token]) {
    assert.equal((await call("POST", "/api/auth/refresh", { body: { refresh_token: t } })).status, 401);
  }
  assert.equal(await RefreshToken.count({ where: { user_id: s.user.id, revoked_at: null } }), 0);
});

test("expired refresh token -> 401 and gets cleaned up", async () => {
  const s = await login();
  await RefreshToken.update({ expires_at: new Date(Date.now() - 1000) }, { where: { user_id: s.user.id } });
  assert.equal((await call("POST", "/api/auth/refresh", { body: { refresh_token: s.refresh_token } })).status, 401);
  await authService.refresh("x").catch(() => {}); // triggers cleanup
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(await RefreshToken.count({ where: { user_id: s.user.id } }), 0);
});

test("logout revokes the token and is idempotent", async () => {
  const s = await login();
  const out = await call("POST", "/api/auth/logout", { body: { refresh_token: s.refresh_token } });
  assert.equal(out.status, 200);
  assert.deepEqual(out.json, { success: true, data: null });
  assert.equal((await call("POST", "/api/auth/refresh", { body: { refresh_token: s.refresh_token } })).status, 401);
  assert.equal((await call("POST", "/api/auth/logout", { body: { refresh_token: s.refresh_token } })).status, 200);
  assert.equal((await call("POST", "/api/auth/logout", { body: {} })).status, 200);
  assert.equal((await call("POST", "/api/auth/logout", { body: { refresh_token: "unknown" } })).status, 200);
});

test("protected endpoints: no/invalid/expired/wrong-secret access token -> 401", async () => {
  const s = await login();
  assert.equal((await call("GET", "/api/me")).status, 401);
  assert.equal((await call("GET", "/api/me", { token: "junk" })).status, 401);
  const claims = { algorithm: "HS256", subject: s.user.id, issuer: config.auth.jwtIssuer, audience: config.auth.jwtAudience };
  const expired = jwt.sign({}, config.auth.jwtSecret, { ...claims, expiresIn: -10 });
  const r = await call("GET", "/api/paths", { token: expired });
  assert.equal(r.status, 401);
  assert.equal(r.json.success, false);
  const forged = jwt.sign({}, "y".repeat(40), { ...claims, expiresIn: 60 });
  assert.equal((await call("GET", "/api/me", { token: forged })).status, 401);
  const wrongAud = jwt.sign({}, config.auth.jwtSecret, { ...claims, audience: "other", expiresIn: 60 });
  assert.equal((await call("GET", "/api/me", { token: wrongAud })).status, 401);
  assert.equal((await call("POST", "/api/auth/sync")).status, 404);
});

test("GET /api/me returns the user", async () => {
  const s = await login();
  const r = await call("GET", "/api/me", { token: s.access_token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.data, s.user);
});

test("new JWT works on paths/runs; users cannot see each other's paths", async () => {
  const a = await login();
  const b = await login();
  const created = await call("POST", "/api/paths", {
    token: a.access_token,
    body: { name: "Istanbul-Milan", start_lat: 41.0, start_lng: 28.9, end_lat: 45.46, end_lng: 9.19 },
  });
  assert.equal(created.status, 201);
  const pathId = created.json.data.id;
  const now = Date.now();
  const run = await call("POST", `/api/paths/${pathId}/runs`, {
    token: a.access_token,
    body: {
      distance: 5000,
      duration: 1800,
      started_at: new Date(now - 3600000).toISOString(),
      ended_at: new Date(now - 1800000).toISOString(),
    },
  });
  assert.equal(run.status, 201);
  assert.equal(run.json.data.path.completed_distance, 5000);
  assert.equal((await call("GET", `/api/paths/${pathId}`, { token: b.access_token })).status, 404);
  assert.equal((await call("GET", "/api/stats", { token: a.access_token })).status, 200);
});

test("DELETE /api/me soft-deletes: data kept, sessions revoked, access is cut immediately", async () => {
  const s = await login();
  const created = await call("POST", "/api/paths", {
    token: s.access_token,
    body: { name: "P", start_lat: 0, start_lng: 0, end_lat: 0, end_lng: 1 },
  });
  const pathId = created.json.data.id;
  const now = Date.now();
  await call("POST", `/api/paths/${pathId}/runs`, {
    token: s.access_token,
    body: { distance: 1000, duration: 600, started_at: new Date(now - 3600000).toISOString(), ended_at: new Date(now - 3000000).toISOString() },
  });

  const del = await call("DELETE", "/api/me", { token: s.access_token });
  assert.equal(del.json.success, true);
  assert.ok(Math.abs(new Date(del.json.data.deletion_scheduled_at).getTime() - (Date.now() + 14 * 86400000)) < 60000);
  const u = await User.findByPk(s.user.id);
  assert.ok(u.deactivated_at);
  assert.equal(await Path.count({ where: { user_id: s.user.id } }), 1);
  assert.equal(await Run.count({ where: { user_id: s.user.id } }), 1);
  assert.equal(await RefreshToken.count({ where: { user_id: s.user.id, revoked_at: null } }), 0);
  assert.equal((await call("GET", "/api/me", { token: s.access_token })).status, 401);
  assert.equal((await call("POST", "/api/auth/refresh", { body: { refresh_token: s.refresh_token } })).status, 401);
  // signing in with Google again is refused with 403 ACCOUNT_DEACTIVATED (same Google profile)
  const again = await call("POST", "/api/auth/google", { body: { id_token: mockToken(s.profile) } });
  assert.equal(again.status, 403);
  assert.equal(again.json.code, "ACCOUNT_DEACTIVATED");
  assert.equal(await User.count({ where: { email: s.profile.email } }), 1);
});

test("body errors are 4xx without stack traces; security headers set; no x-powered-by", async () => {
  const raw = (body, headers = {}) =>
    fetch(base + "/api/auth/login", { method: "POST", headers: { "content-type": "application/json", ...headers }, body });
  const bad = await raw("{not json");
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).message, "Invalid JSON body.");
  const big = await raw(JSON.stringify({ email: "a@b.co", password: "x".repeat(30000) }));
  assert.equal(big.status, 413);
  const enc = await raw("{}", { "content-encoding": "gzip" });
  assert.equal(enc.status, 415);
  const unk = await raw("{}", { "content-encoding": "foo" });
  assert.equal(unk.status, 415);
  assert.equal(unk.headers.get("x-powered-by"), null);
  assert.equal(unk.headers.get("x-content-type-options"), "nosniff");
  assert.equal(unk.headers.get("cache-control"), "no-store");
});
