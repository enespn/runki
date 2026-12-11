const crypto = require("node:crypto");
const config = require("../config/env");
const AppError = require("../utils/AppError");

const digest = (v) => crypto.createHash("sha256").update(v).digest();

// Guards /internal/* endpoints. No CRON_SECRET configured => 404 (endpoint effectively does not exist).
module.exports = (req, res, next) => {
  const secret = config.cronSecret;
  if (!secret) return next(new AppError("Not found.", 404));
  const m = /^Bearer (.+)$/.exec(req.get("authorization") || "");
  // Hash both sides so timingSafeEqual gets equal-length buffers.
  if (!m || !crypto.timingSafeEqual(digest(m[1]), digest(secret))) return next(new AppError("Unauthorized.", 401));
  next();
};
