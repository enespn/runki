const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const config = require("../config/env");
const { RefreshToken } = require("../models");
const AppError = require("../utils/AppError");

const { jwtSecret, jwtIssuer, jwtAudience, accessTtlSeconds, refreshTtlDays } = config.auth;
const DAY_MS = 86400000;

// ---- Access token: JWT HS256, claims sub/iss/aud/iat/exp ----
exports.signAccessToken = (userId) =>
  jwt.sign({}, jwtSecret, {
    algorithm: "HS256",
    subject: userId,
    issuer: jwtIssuer,
    audience: jwtAudience,
    expiresIn: accessTtlSeconds,
  });

// Returns the user id (sub) or throws AppError 401.
exports.verifyAccessToken = (token) => {
  try {
    const payload = jwt.verify(token, jwtSecret, {
      algorithms: ["HS256"],
      issuer: jwtIssuer,
      audience: jwtAudience,
    });
    if (!payload.sub) throw new Error("no sub");
    return payload.sub;
  } catch {
    throw new AppError("Invalid or expired access token.", 401);
  }
};

exports.accessTtlSeconds = accessTtlSeconds;

// ---- Refresh token: opaque random value, only its sha256 hash is stored ----
exports.hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

exports.issueRefreshToken = async (userId, userAgent, transaction) => {
  const token = crypto.randomBytes(32).toString("base64url");
  const row = await RefreshToken.create(
    {
      user_id: userId,
      token_hash: exports.hashToken(token),
      expires_at: new Date(Date.now() + refreshTtlDays * DAY_MS),
      user_agent: userAgent ? String(userAgent).slice(0, 512) : null,
    },
    { transaction }
  );
  return { token, row };
};

exports.revokeAllForUser = (userId, transaction) =>
  RefreshToken.update(
    { revoked_at: new Date() },
    { where: { user_id: userId, revoked_at: null }, transaction }
  );

// Expired tokens (revoked or not) can never be used again, so they are safe to delete.
exports.cleanupExpired = () => RefreshToken.destroy({ where: { expires_at: { [Op.lt]: new Date() } } });
