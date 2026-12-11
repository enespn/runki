const tokenService = require("../services/tokenService");
const userService = require("../services/userService");
const AppError = require("../utils/AppError");

// Verifies `Authorization: Bearer <access_token>` and sets req.userId from the token (never from body/query).
module.exports = async (req, res, next) => {
  try {
    const header = req.get("authorization") || "";
    const match = /^Bearer\s+(\S+)$/i.exec(header);
    if (!match) throw new AppError("Unauthorized", 401);
    const userId = tokenService.verifyAccessToken(match[1]);
    // Deleted/deactivated accounts must lose access immediately, not when the access token expires.
    if (!(await userService.isActive(userId))) throw new AppError("Unauthorized", 401);
    req.userId = userId;
    next();
  } catch (err) {
    next(err);
  }
};
