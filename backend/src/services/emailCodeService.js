const crypto = require("node:crypto");
const { QueryTypes, Op } = require("sequelize");
const config = require("../config/env");
const { sequelize, EmailCode } = require("../models");
const AppError = require("../utils/AppError");

const CODE_TTL_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const HOUR_MS = 3600000;
// Max codes issued per user+purpose per hour.
const HOURLY_LIMIT = { verify_email: 5, reset_password: 3, delete_account: 3 };

exports.ttlMinutes = CODE_TTL_MS / 60000;

const hashCode = (userId, purpose, code) =>
  crypto.createHmac("sha256", config.auth.jwtSecret).update(`${userId}:${purpose}:${code}`).digest("hex");

const safeEqualHex = (a, b) => {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

exports.isRateLimited = async (userId, purpose, transaction) => {
  const n = await EmailCode.count({
    where: { user_id: userId, purpose, created_at: { [Op.gt]: new Date(Date.now() - HOUR_MS) } },
    transaction,
  });
  return n >= HOURLY_LIMIT[purpose];
};

// Cancels all previous codes for (user, purpose) and creates a fresh one. Returns the plain code.
exports.issue = async (userId, purpose, transaction) => {
  await EmailCode.update(
    { consumed_at: new Date() },
    { where: { user_id: userId, purpose, consumed_at: null }, transaction }
  );
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  await EmailCode.create(
    { user_id: userId, purpose, code_hash: hashCode(userId, purpose, code), expires_at: new Date(Date.now() + CODE_TTL_MS) },
    { transaction }
  );
  return code;
};

exports.invalidateAll = (userId, transaction) =>
  EmailCode.update({ consumed_at: new Date() }, { where: { user_id: userId, consumed_at: null }, transaction });

const invalid = () => new AppError("Invalid or expired code.", 400, "INVALID_CODE");

// Checks a code. Every guess is counted atomically BEFORE comparing (so concurrent guessing cannot exceed
// MAX_ATTEMPTS). The 5th wrong guess burns the code and answers 429 TOO_MANY_ATTEMPTS; later guesses on the
// burned code also get 429 until it expires (request a new code). Returns the code row; call consume() next.
exports.check = async (userId, purpose, code) => {
  const rows = await sequelize.query(
    `UPDATE email_codes SET attempts = attempts + 1
     WHERE id = (SELECT id FROM email_codes WHERE user_id = :userId AND purpose = :purpose
                 AND consumed_at IS NULL AND expires_at > now() AND attempts < :max
                 ORDER BY created_at DESC LIMIT 1)
       AND consumed_at IS NULL AND attempts < :max
     RETURNING id, code_hash, attempts`,
    { replacements: { userId, purpose, max: MAX_ATTEMPTS }, type: QueryTypes.SELECT }
  );
  if (!rows.length) {
    const latest = await EmailCode.findOne({ where: { user_id: userId, purpose }, order: [["created_at", "DESC"]] });
    if (latest && latest.attempts >= MAX_ATTEMPTS && latest.expires_at.getTime() > Date.now()) {
      throw new AppError("Too many attempts. Request a new code.", 429, "TOO_MANY_ATTEMPTS");
    }
    throw invalid();
  }
  const row = rows[0];
  if (/^\d{6}$/.test(code) && safeEqualHex(row.code_hash, hashCode(userId, purpose, code))) return row;
  if (row.attempts >= MAX_ATTEMPTS) {
    await EmailCode.update({ consumed_at: new Date() }, { where: { id: row.id } });
    throw new AppError("Too many attempts. Request a new code.", 429, "TOO_MANY_ATTEMPTS");
  }
  throw invalid();
};

// Single-use: succeeds only once. Run inside the caller's transaction.
exports.consume = async (row, transaction) => {
  const [count] = await EmailCode.update(
    { consumed_at: new Date() },
    { where: { id: row.id, consumed_at: null }, transaction }
  );
  if (!count) throw invalid();
};
