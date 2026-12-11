const rateLimit = require("express-rate-limit");
const config = require("../config/env");

// 20 requests / 15 min / IP on auth endpoints. Disabled under NODE_ENV=test.
module.exports = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => config.nodeEnv === "test",
  message: { success: false, message: "Too many requests, please try again later." },
});
