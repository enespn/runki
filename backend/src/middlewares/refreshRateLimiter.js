const rateLimit = require("express-rate-limit");
const config = require("../config/env");

// Token refresh/logout: separate bucket and a much higher limit than login/register (authRateLimiter), so
// credential-guessing traffic from one IP cannot lock the app's token refreshes out. 100 / 15 min / IP.
module.exports = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => config.nodeEnv === "test",
  message: { success: false, message: "Too many requests, please try again later." },
});
