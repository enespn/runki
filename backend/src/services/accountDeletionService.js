const { sequelize, User } = require("../models");
const emailCodeService = require("./emailCodeService");
const mailService = require("./mailService");
const userService = require("./userService");
const AppError = require("../utils/AppError");
const background = require("../utils/background");

const PURPOSE = "delete_account";

// Public web flow (no login). Always resolves quickly with no information leak: the lookup, code issuing and
// mail delivery for an active account all happen in the background; unknown/deactivated e-mails get nothing.
exports.requestCode = async ({ email }) => {
  const user = await User.findOne({ where: { email, deactivated_at: null } });
  if (!user) return;
  background.run("account deletion code", async () => {
    if (await emailCodeService.isRateLimited(user.id, PURPOSE)) return;
    const code = await sequelize.transaction((t) => emailCodeService.issue(user.id, PURPOSE, t));
    await mailService
      .sendCode({ to: user.email, purpose: PURPOSE, code, ttlMinutes: emailCodeService.ttlMinutes })
      .catch((e) => console.error("account deletion e-mail failed:", e.message));
  });
};

// -> { deletion_scheduled_at } or INVALID_CODE (400) / TOO_MANY_ATTEMPTS (429).
exports.confirm = async ({ email, code }) => {
  const user = await User.findOne({ where: { email, deactivated_at: null } });
  if (!user) throw new AppError("Invalid or expired code.", 400, "INVALID_CODE");
  const row = await emailCodeService.check(user.id, PURPOSE, code);
  return sequelize.transaction(async (transaction) => {
    await emailCodeService.consume(row, transaction);
    return { deletion_scheduled_at: await userService.deleteAccount(user.id, transaction) };
  });
};
