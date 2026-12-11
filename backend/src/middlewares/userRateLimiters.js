const rateLimit = require("express-rate-limit");
const config = require("../config/env");

// Per-USER limiters (key = req.userId, so mount them after requireAuth). Disabled under NODE_ENV=test.
const perUser = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    keyGenerator: (req) => req.userId,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => config.nodeEnv === "test",
    message: { success: false, message: "Too many requests, please try again later." },
  });

// Geocode proxy (Nominatim allows 1 req/s for the whole server): 60 / min / user.
exports.geocodeLimiter = perUser(60 * 1000, 60);
// Route creation can trigger reverse-geocoding: 30 / hour / user.
exports.pathCreateLimiter = perUser(60 * 60 * 1000, 30);
