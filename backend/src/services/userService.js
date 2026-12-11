const { Op } = require("sequelize");
const config = require("../config/env");
const { sequelize, User } = require("../models");
const tokenService = require("./tokenService");
const emailCodeService = require("./emailCodeService");
const AppError = require("../utils/AppError");

const DAY_MS = 86400000;
const graceMs = () => config.accountDeletion.graceDays * DAY_MS;

// "Active" = exists and not soft-deleted.
exports.isActive = async (id) => Boolean(await User.count({ where: { id, deactivated_at: null } }));

exports.getById = async (id) => {
  const user = await User.findOne({ where: { id, deactivated_at: null } });
  if (!user) throw new AppError("User not found.", 404);
  return user;
};

// Deactivates the account now (sessions + pending e-mail codes revoked); purgeDeactivated() deletes it for good
// once the grace period has passed. Returns the ISO time of the permanent deletion. Safe to run inside the
// caller's transaction; calling it again keeps the original deactivation time.
exports.deleteAccount = async (id, outerTransaction) => {
  const work = async (transaction) => {
    await User.update({ deactivated_at: new Date() }, { where: { id, deactivated_at: null }, transaction });
    await tokenService.revokeAllForUser(id, transaction);
    await emailCodeService.invalidateAll(id, transaction);
    const user = await User.findByPk(id, { attributes: ["deactivated_at"], transaction });
    const since = user?.deactivated_at ? user.deactivated_at.getTime() : Date.now();
    return new Date(since + graceMs()).toISOString();
  };
  return outerTransaction ? work(outerTransaction) : sequelize.transaction(work);
};

// Permanently deletes accounts deactivated longer than the grace period. Paths, runs, refresh tokens and e-mail
// codes go with them (ON DELETE CASCADE). Returns the number of deleted users.
exports.purgeDeactivated = () =>
  User.destroy({ where: { deactivated_at: { [Op.lt]: new Date(Date.now() - graceMs()) } } });
