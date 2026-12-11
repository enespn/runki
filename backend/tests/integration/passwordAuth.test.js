// E-mail/password auth over HTTP against the test database. Mailer and Google verifier are mocked.
require("dotenv").config();
process.env.NODE_ENV = "test";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const app = require("../../src/app");
const authService = require("../../src/services/authService");
const mailService = require("../../src/services/mailService");
const background = require("../../src/utils/background");
const { sequelize, User, EmailCode, RefreshToken } = require("../../src/models");

let server;
let base;
const emails = [];
const mails = []; // { to, purpose, code }
const googleTokens = new Map();

const newEmail = () => {
  const e = `pw_${crypto.randomUUID()}@test.invalid`;
  emails.push(e);
  return e;
};
const lastCode = (to, purpose) => [...mails].reverse().find((m) => m.to === to && m.purpose === purpose)?.code;
const PW = "correct-horse-1";

const call = async (path, body) => {
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  await background.idle(); // mails / post-response work are fire-and-forget
  return { status: res.status, json: await res.json() };
};
const verifyCall = (body) => call("/api/auth/register/verify", { password: PW, ...body });
const register = (email, password = PW, name = "Pw User") => call("/api/auth/register", { email, password, name });
const verified = async (email, password = PW) => {
  await register(email, password);
  const r = await verifyCall({ email, code: lastCode(email, "verify_email"), password });
  assert.equal(r.status, 200);
  return r.json.data;
};
const wrongCode = (real) => (real === "000000" ? "111111" : "000000");

test.before(async () => {
  authService.setConfiguredCheck(() => true);
  authService.setGoogleVerifier(async (t) => {
    if (!googleTokens.has(t)) throw new Error("bad");
    return googleTokens.get(t);
  });
  mailService.setSender(async (m) => {
    mails.push({ to: m.to, purpose: m.purpose, code: m.code });
  });
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  try {
    await User.destroy({ where: { email: emails } });
  } finally {
    mailService.setSender(null);
    await new Promise((r) => server.close(r));
    await sequelize.close();
  }
});

test("register -> 202, hashed password + hashed code stored, no session until verified", async () => {
  const email = newEmail();
  const r = await register(email.toUpperCase());
  assert.equal(r.status, 202);
  assert.deepEqual(r.json, { success: true, data: { status: "verification_required", email } });
  const user = await User.findOne({ where: { email } });
  assert.equal(user.email_verified, false);
  assert.equal(user.password_hash, null); // password is only set at verification
  const code = lastCode(email, "verify_email");
  assert.match(code, /^\d{6}$/);
  const row = await EmailCode.findOne({ where: { user_id: user.id } });
  assert.notEqual(row.code_hash, code);
  assert.equal(row.code_hash.length, 64);

  const login = await call("/api/auth/login", { email, password: PW });
  assert.equal(login.status, 403);
  assert.equal(login.json.code, "EMAIL_NOT_VERIFIED");
  const badPw = await call("/api/auth/login", { email, password: "wrong-password" });
  assert.equal(badPw.status, 403);
  assert.equal(badPw.json.code, "EMAIL_NOT_VERIFIED");
});

test("register -> verify -> session; user DTO never leaks password_hash; login works", async () => {
  const email = newEmail();
  const s = await verified(email);
  assert.ok(s.access_token && s.refresh_token && s.expires_in);
  assert.deepEqual(Object.keys(s.user).sort(), ["avatar_url", "created_at", "email", "id", "name"]);
  assert.ok(!JSON.stringify(s).includes("password"));
  assert.equal((await User.findOne({ where: { email } })).email_verified, true);

  const l = await call("/api/auth/login", { email: ` ${email.toUpperCase()} `, password: PW });
  assert.equal(l.status, 200);
  assert.equal(l.json.data.user.id, s.user.id);
  assert.ok(!JSON.stringify(l.json).includes("password"));

  const me = await fetch(base + "/api/me", { headers: { authorization: `Bearer ${s.access_token}` } });
  assert.equal(me.status, 200);
  assert.ok(!JSON.stringify(await me.json()).includes("password_hash"));

  assert.equal((await call("/api/auth/login", { email, password: "nope-nope-nope" })).status, 401);
  assert.equal((await call("/api/auth/login", { email: newEmail(), password: PW })).status, 401);
  // a used code cannot be reused
  const again = await verifyCall({ email, code: lastCode(email, "verify_email") });
  assert.equal(again.status, 400);
  assert.equal(again.json.code, "INVALID_CODE");
});

test("same-email rule: all branches of /register", async () => {
  // unverified + re-register: nothing about the pending account changes, new code, old code dead
  const a = newEmail();
  await register(a, PW, "First");
  const oldCode = lastCode(a, "verify_email");
  const r2 = await register(a, "another-pass-2", "Second");
  assert.equal(r2.status, 202);
  const newCode = lastCode(a, "verify_email");
  assert.equal(await User.count({ where: { email: a } }), 1);
  const pending = await User.findOne({ where: { email: a } });
  assert.equal(pending.name, "First");
  assert.equal(pending.password_hash, null);
  if (oldCode !== newCode) {
    const bad = await verifyCall({ email: a, code: oldCode });
    assert.equal(bad.status, 400);
  }
  assert.equal((await verifyCall({ email: a, code: newCode, password: "another-pass-2" })).status, 200);
  assert.equal((await call("/api/auth/login", { email: a, password: PW })).status, 401); // only the verify-time password works
  assert.equal((await call("/api/auth/login", { email: a, password: "another-pass-2" })).status, 200);

  // verified + right password -> session (200); wrong password -> 409 EMAIL_EXISTS
  const ok = await register(a, "another-pass-2");
  assert.equal(ok.status, 200);
  assert.ok(ok.json.data.access_token);
  const conflict = await register(a, "totally-different-1");
  assert.equal(conflict.status, 409);
  assert.equal(conflict.json.code, "EMAIL_EXISTS");
  assert.equal(conflict.json.success, false);

  // google-only account -> 409 EMAIL_EXISTS, no second account
  const g = newEmail();
  googleTokens.set("g1", { sub: `g_${crypto.randomUUID()}`, email: g, email_verified: true, name: "G" });
  assert.equal((await call("/api/auth/google", { id_token: "g1" })).status, 200);
  const gc = await register(g);
  assert.equal(gc.status, 409);
  assert.equal(gc.json.code, "EMAIL_EXISTS");
  assert.equal(await User.count({ where: { email: g } }), 1);
  // login on google-only account
  const gl = await call("/api/auth/login", { email: g, password: PW });
  assert.equal(gl.status, 401);
  assert.equal(gl.json.code, "USE_GOOGLE_OR_RESET");
});

test("google sign-in claims a pending account: password dropped, codes dead, verified", async () => {
  const email = newEmail();
  await register(email);
  const code = lastCode(email, "verify_email");
  const user = await User.findOne({ where: { email } });
  await RefreshToken.create({ user_id: user.id, token_hash: crypto.randomBytes(32).toString("hex"), expires_at: new Date(Date.now() + 1e6) });

  const sub = `g_${crypto.randomUUID()}`;
  googleTokens.set("g2", { sub, email: email.toUpperCase(), email_verified: true, name: "Owner" });
  const g = await call("/api/auth/google", { id_token: "g2" });
  assert.equal(g.status, 200);
  assert.equal(g.json.data.is_new_user, false);
  assert.equal(g.json.data.user.id, user.id);
  await user.reload();
  assert.equal(user.google_sub, sub);
  assert.equal(user.password_hash, null);
  assert.equal(user.email_verified, true);
  assert.equal(await RefreshToken.count({ where: { user_id: user.id, revoked_at: null } }), 1); // only the new session
  assert.equal(await User.count({ where: { email } }), 1);
  assert.equal((await verifyCall({ email, code })).status, 400);
  assert.equal((await call("/api/auth/login", { email, password: PW })).status, 401);
});

test("google sign-in links a VERIFIED password account and keeps its password", async () => {
  const email = newEmail();
  const s = await verified(email);
  googleTokens.set("g3", { sub: `g_${crypto.randomUUID()}`, email, email_verified: true, name: "X" });
  const g = await call("/api/auth/google", { id_token: "g3" });
  assert.equal(g.status, 200);
  assert.equal(g.json.data.user.id, s.user.id);
  assert.equal((await call("/api/auth/login", { email, password: PW })).status, 200);
});

test("verify: wrong code 400 INVALID_CODE; 5 wrong attempts burn the code (429, then correct code rejected)", async () => {
  const email = newEmail();
  await register(email);
  const code = lastCode(email, "verify_email");
  const bad = wrongCode(code);
  for (let i = 0; i < 4; i += 1) {
    const r = await verifyCall({ email, code: bad });
    assert.equal(r.status, 400);
    assert.equal(r.json.code, "INVALID_CODE");
  }
  const fifth = await verifyCall({ email, code: bad });
  assert.equal(fifth.status, 429);
  assert.equal(fifth.json.code, "TOO_MANY_ATTEMPTS");
  const right = await verifyCall({ email, code });
  assert.equal(right.status, 429);
  // a fresh code works again
  await call("/api/auth/register/resend", { email });
  const fresh = lastCode(email, "verify_email");
  assert.equal((await verifyCall({ email, code: fresh })).status, 200);
});

test("expired code -> 400 INVALID_CODE; unknown e-mail -> 400; malformed -> 400", async () => {
  const email = newEmail();
  await register(email);
  const user = await User.findOne({ where: { email } });
  await EmailCode.update({ expires_at: new Date(Date.now() - 1000) }, { where: { user_id: user.id } });
  const r = await verifyCall({ email, code: lastCode(email, "verify_email") });
  assert.equal(r.status, 400);
  assert.equal(r.json.code, "INVALID_CODE");
  assert.equal((await verifyCall({ email: newEmail(), code: "123456" })).status, 400);
  assert.equal((await verifyCall({ email, code: "12ab" })).status, 400);
  assert.equal((await register(newEmail(), "short")).status, 400);
  assert.equal((await register(newEmail(), "12345678")).status, 400); // no letter
  assert.equal((await register(newEmail(), "abcdefgh")).status, 400); // no digit
  assert.equal((await register(newEmail(), "x".repeat(73))).status, 400);
  assert.equal((await register("not-an-email")).status, 400);
});

test("resend: always 200, only mails pending accounts, per-user hourly limit", async () => {
  const unknown = newEmail();
  const before = mails.length;
  assert.equal((await call("/api/auth/register/resend", { email: unknown })).status, 200);
  assert.equal(mails.length, before);

  const email = newEmail();
  await register(email); // code #1
  for (let i = 0; i < 6; i += 1) assert.equal((await call("/api/auth/register/resend", { email })).status, 200);
  assert.equal(mails.filter((m) => m.to === email).length, 5); // capped at 5/hour
  assert.equal((await register(email)).status, 429);

  const done = newEmail();
  await verified(done);
  const n = mails.length;
  assert.equal((await call("/api/auth/register/resend", { email: done })).status, 200);
  assert.equal(mails.length, n);
});

test("forgot/reset: sets password, verifies, revokes all sessions, returns session; limit 3/hour", async () => {
  const email = newEmail();
  const s = await verified(email);

  const n = mails.length;
  assert.equal((await call("/api/auth/password/forgot", { email: newEmail() })).status, 200);
  assert.equal(mails.length, n); // unknown: nothing sent, still 200

  const f = await call("/api/auth/password/forgot", { email });
  assert.deepEqual(f.json, { success: true, data: null });
  const code = lastCode(email, "reset_password");
  assert.match(code, /^\d{6}$/);

  const bad = await call("/api/auth/password/reset", { email, code: wrongCode(code), new_password: "brand-new-pass-1" });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.code, "INVALID_CODE");
  const weak = await call("/api/auth/password/reset", { email, code, new_password: "short" });
  assert.equal(weak.status, 400);
  const noDigit = await call("/api/auth/password/reset", { email, code, new_password: "onlyletters" });
  assert.equal(noDigit.status, 400);
  assert.match(noDigit.json.message, /at least one letter and one digit/);

  const ok = await call("/api/auth/password/reset", { email, code, new_password: "brand-new-pass-1" });
  assert.equal(ok.status, 200);
  assert.ok(ok.json.data.access_token);
  assert.ok(!JSON.stringify(ok.json).includes("password"));
  assert.equal(await RefreshToken.count({ where: { user_id: s.user.id, revoked_at: null } }), 1);
  assert.equal((await call("/api/auth/refresh", { refresh_token: s.refresh_token })).status, 401);
  assert.equal((await call("/api/auth/login", { email, password: PW })).status, 401);
  assert.equal((await call("/api/auth/login", { email, password: "brand-new-pass-1" })).status, 200);
  assert.equal((await call("/api/auth/password/reset", { email, code, new_password: "brand-new-pass-2" })).status, 400); // single use

  await call("/api/auth/password/forgot", { email });
  await call("/api/auth/password/forgot", { email });
  const sent = mails.filter((m) => m.to === email && m.purpose === "reset_password").length;
  assert.equal(sent, 3);
  await call("/api/auth/password/forgot", { email });
  assert.equal(mails.filter((m) => m.to === email && m.purpose === "reset_password").length, 3);
});

test("reset adds a password to a Google-only account and verifies a pending one", async () => {
  const g = newEmail();
  googleTokens.set("g4", { sub: `g_${crypto.randomUUID()}`, email: g, email_verified: true, name: "G" });
  await call("/api/auth/google", { id_token: "g4" });
  await call("/api/auth/password/forgot", { email: g });
  const r = await call("/api/auth/password/reset", { email: g, code: lastCode(g, "reset_password"), new_password: "google-added-pw1" });
  assert.equal(r.status, 200);
  assert.equal((await call("/api/auth/login", { email: g, password: "google-added-pw1" })).status, 200);

  const p = newEmail();
  await register(p);
  await call("/api/auth/password/forgot", { email: p });
  const r2 = await call("/api/auth/password/reset", { email: p, code: lastCode(p, "reset_password"), new_password: "pending-reset-pw1" });
  assert.equal(r2.status, 200);
  assert.equal((await User.findOne({ where: { email: p } })).email_verified, true);
});

test("reset code attempts: 5 wrong guesses burn it", async () => {
  const email = newEmail();
  await verified(email);
  await call("/api/auth/password/forgot", { email });
  const code = lastCode(email, "reset_password");
  const bad = wrongCode(code);
  const body = (c) => ({ email, code: c, new_password: "whatever-pass-1" });
  for (let i = 0; i < 4; i += 1) assert.equal((await call("/api/auth/password/reset", body(bad))).status, 400);
  assert.equal((await call("/api/auth/password/reset", body(bad))).status, 429);
  assert.equal((await call("/api/auth/password/reset", body(code))).status, 429);
});

test("M-1: a third party re-registering a pending e-mail cannot set the password; verify sets it", async () => {
  const email = newEmail();
  await register(email, "victim-pass-1", "Victim");
  await register(email, "attacker-pass-1", "Attacker"); // attacker re-registers: new code goes to the mailbox owner
  const code = lastCode(email, "verify_email");
  const user = await User.findOne({ where: { email } });
  assert.equal(user.name, "Victim");
  assert.equal(user.password_hash, null);

  // verify needs a (valid) password
  const missing = await verifyCall({ email, code, password: undefined });
  assert.equal(missing.status, 400);
  const weak = await verifyCall({ email, code, password: "weakpass" });
  assert.equal(weak.status, 400);
  const ok = await verifyCall({ email, code, password: "owner-chosen-1" });
  assert.equal(ok.status, 200);
  assert.equal((await call("/api/auth/login", { email, password: "attacker-pass-1" })).status, 401);
  assert.equal((await call("/api/auth/login", { email, password: "victim-pass-1" })).status, 401);
  assert.equal((await call("/api/auth/login", { email, password: "owner-chosen-1" })).status, 200);
});

test("M-5: per-account login throttle (10 failures / window) is independent of the IP limiter", async () => {
  const email = newEmail();
  await verified(email);
  for (let i = 0; i < 10; i += 1) assert.equal((await call("/api/auth/login", { email, password: "wrong-pass-1" })).status, 401);
  const blocked = await call("/api/auth/login", { email, password: PW }); // even the right password
  assert.equal(blocked.status, 429);
  assert.equal(blocked.json.code, "TOO_MANY_ATTEMPTS");
  // unknown e-mails are throttled the same way (no existence leak); other accounts are unaffected
  const ghost = newEmail();
  for (let i = 0; i < 10; i += 1) await call("/api/auth/login", { email: ghost, password: "wrong-pass-1" });
  assert.equal((await call("/api/auth/login", { email: ghost, password: "wrong-pass-1" })).status, 429);
  const other = newEmail();
  await verified(other);
  assert.equal((await call("/api/auth/login", { email: other, password: PW })).status, 200);
  // a successful login resets the counter
  const c = newEmail();
  await verified(c);
  for (let i = 0; i < 9; i += 1) await call("/api/auth/login", { email: c, password: "wrong-pass-1" });
  assert.equal((await call("/api/auth/login", { email: c, password: PW })).status, 200);
  for (let i = 0; i < 9; i += 1) assert.equal((await call("/api/auth/login", { email: c, password: "wrong-pass-1" })).status, 401);
});

test("soft-deleted account: every auth path answers 403 ACCOUNT_DEACTIVATED; data kept; DB re-activation works", async () => {
  const email = newEmail();
  const s = await verified(email);
  await call("/api/auth/password/forgot", { email }); // leaves a pending reset code
  const resetCode = lastCode(email, "reset_password");

  const del = await fetch(base + "/api/me", { method: "DELETE", headers: { authorization: `Bearer ${s.access_token}` } });
  assert.equal(del.status, 200);
  const user = await User.findOne({ where: { email } });
  assert.ok(user.deactivated_at);
  assert.equal(await RefreshToken.count({ where: { user_id: user.id, revoked_at: null } }), 0);
  assert.equal(await EmailCode.count({ where: { user_id: user.id, consumed_at: null } }), 0);

  const me = await fetch(base + "/api/me", { headers: { authorization: `Bearer ${s.access_token}` } });
  assert.equal(me.status, 401);
  assert.equal((await call("/api/auth/refresh", { refresh_token: s.refresh_token })).status, 401);

  const gone = (r) => {
    assert.equal(r.status, 403);
    assert.equal(r.json.code, "ACCOUNT_DEACTIVATED");
    assert.equal(r.json.message, "This account has been deactivated. Contact support to restore it.");
  };
  gone(await call("/api/auth/login", { email, password: PW }));
  assert.equal((await call("/api/auth/login", { email, password: "wrong-pass-1" })).status, 401); // no existence leak
  gone(await register(email));
  gone(await call("/api/auth/password/reset", { email, code: resetCode, new_password: "brand-new-pass-1" }));
  googleTokens.set("gd", { sub: user.google_sub || `g_${crypto.randomUUID()}`, email, email_verified: true, name: "G" });
  gone(await call("/api/auth/google", { id_token: "gd" }));

  const n = mails.length;
  const f = await call("/api/auth/password/forgot", { email });
  assert.equal(f.status, 200);
  assert.equal(mails.length, n); // no code for a deactivated account
  assert.equal(await User.count({ where: { email } }), 1); // no second account

  await user.update({ deactivated_at: null }); // re-activation (DB only)
  assert.equal((await call("/api/auth/login", { email, password: PW })).status, 200);
});
