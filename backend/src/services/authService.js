const { UniqueConstraintError } = require("sequelize");
const config = require("../config/env");
const { sequelize, User, RefreshToken } = require("../models");
const tokenService = require("./tokenService");
const emailCodeService = require("./emailCodeService");
const defaultGoogleVerifier = require("./googleVerifier");
const AppError = require("../utils/AppError");

const defaultConfiguredCheck = () => Boolean(config.auth.googleWebClientId);
let googleVerifier = defaultGoogleVerifier;
let isConfigured = defaultConfiguredCheck;

// Injection points so tests can mock Google verification.
exports.setGoogleVerifier = (fn) => {
  googleVerifier = fn || defaultGoogleVerifier;
};
exports.setConfiguredCheck = (fn) => {
  isConfigured = fn || defaultConfiguredCheck;
};

const invalidGoogle = () => new AppError("Invalid Google token.", 401);
const invalidRefresh = () => new AppError("Invalid refresh token.", 401);

// Finds the account by google_sub, else by (lower-case) e-mail, else creates it. Retries once if a
// concurrent request created the same user (unique violation).
const upsertUser = async (profile) => {
  const email = profile.email.trim().toLowerCase();
  const name = (profile.name || "").trim() || email.split("@")[0];
  const avatar = profile.picture || null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const bySub = await User.findOne({ where: { google_sub: profile.sub } });
      if (bySub) {
        if (bySub.deactivated_at) throw AppError.accountDeactivated();
        const patch = {};
        if (bySub.name !== name) patch.name = name;
        if (bySub.avatar_url !== avatar) patch.avatar_url = avatar;
        if (!bySub.email_verified) patch.email_verified = true;
        if (Object.keys(patch).length) await bySub.update(patch);
        if (bySub.email !== email && !(await User.count({ where: { email } }))) await bySub.update({ email });
        return { user: bySub, isNewUser: false };
      }

      const byEmail = await User.findOne({ where: { email } });
      if (byEmail) {
        if (byEmail.deactivated_at) throw AppError.accountDeactivated();
        if (byEmail.google_sub && byEmail.google_sub !== profile.sub) throw new AppError("Account conflict.", 409);
        const patch = { google_sub: profile.sub, email_verified: true };
        if (!byEmail.avatar_url && avatar) patch.avatar_url = avatar;
        const wasUnverified = !byEmail.email_verified;
        // Unverified = a password sign-up whose owner was never proven; Google proves ownership, so drop
        // that (possibly attacker-chosen) password, its pending codes and any sessions.
        if (wasUnverified) patch.password_hash = null;
        await sequelize.transaction(async (transaction) => {
          await byEmail.update(patch, { transaction });
          if (wasUnverified) {
            await tokenService.revokeAllForUser(byEmail.id, transaction);
            await emailCodeService.invalidateAll(byEmail.id, transaction);
          }
        });
        return { user: byEmail, isNewUser: false };
      }

      const user = await User.create({
        google_sub: profile.sub,
        email,
        name,
        avatar_url: avatar,
        email_verified: true,
      });
      return { user, isNewUser: true };
    } catch (err) {
      if (err instanceof UniqueConstraintError && attempt === 0) continue;
      if (err instanceof UniqueConstraintError) throw new AppError("Account conflict.", 409);
      throw err;
    }
  }
};

const buildSession = async (user, userAgent, transaction) => {
  const { token, row } = await tokenService.issueRefreshToken(user.id, userAgent, transaction);
  return {
    session: {
      access_token: tokenService.signAccessToken(user.id),
      refresh_token: token,
      expires_in: tokenService.accessTtlSeconds,
      user,
    },
    row,
  };
};

exports.buildSession = buildSession;

exports.loginWithGoogle = async (idToken, userAgent) => {
  if (!isConfigured()) throw new AppError("Google sign-in is not configured.", 503);
  if (!idToken) throw invalidGoogle();

  let profile;
  try {
    profile = await googleVerifier(idToken);
  } catch {
    throw invalidGoogle();
  }
  if (!profile || !profile.sub || !profile.email) throw invalidGoogle();
  if (profile.email_verified !== true) throw new AppError("Google account e-mail is not verified.", 403);

  const { user, isNewUser } = await upsertUser(profile);
  const { session } = await buildSession(user, userAgent);
  return { ...session, is_new_user: isNewUser };
};

// Rotation: old token is revoked and replaced by a new one. Presenting an already-rotated token
// (reuse) revokes ALL of the user's refresh tokens.
exports.refresh = async (refreshToken, userAgent) => {
  if (!refreshToken) throw invalidRefresh();
  const hash = tokenService.hashToken(refreshToken);
  tokenService.cleanupExpired().catch((e) => console.error("Refresh token cleanup failed:", e.message));

  const outcome = await sequelize.transaction(async (transaction) => {
    const row = await RefreshToken.findOne({
      where: { token_hash: hash },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!row) return { error: invalidRefresh() };

    if (row.revoked_at) {
      // Rotated token presented again => likely stolen. (Tokens revoked by logout have no replacement.)
      if (row.replaced_by_id) {
        await tokenService.revokeAllForUser(row.user_id, transaction);
        console.warn(`Refresh token reuse detected; revoked all sessions for user ${row.user_id}.`);
      }
      return { error: invalidRefresh() };
    }
    if (row.expires_at.getTime() <= Date.now()) return { error: invalidRefresh() };

    const user = await User.findByPk(row.user_id, { transaction });
    if (!user || user.deactivated_at) return { error: invalidRefresh() };

    const { session, row: next } = await buildSession(user, userAgent, transaction);
    await row.update({ revoked_at: new Date(), replaced_by_id: next.id }, { transaction });
    return { session };
  });

  if (outcome.error) throw outcome.error;
  return outcome.session;
};

// Idempotent: unknown/missing/already revoked tokens are fine.
exports.logout = async (refreshToken) => {
  if (!refreshToken) return;
  await RefreshToken.update(
    { revoked_at: new Date() },
    { where: { token_hash: tokenService.hashToken(refreshToken), revoked_at: null } }
  );
};
