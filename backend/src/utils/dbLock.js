const { sequelize } = require("../models");

// Transaction-scoped advisory lock per user (released on commit/rollback). Serializes quota/overlap checks
// that span several rows, which row locks alone cannot do.
exports.lockUser = (userId, transaction) =>
  sequelize.query("SELECT pg_advisory_xact_lock(7001, hashtext(:userId))", { replacements: { userId }, transaction });
