const { DataTypes } = require("sequelize");

// One-time 6-digit codes (only an HMAC hash is stored).
module.exports = (sequelize) =>
  sequelize.define(
    "EmailCode",
    {
      id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
      user_id: { type: DataTypes.UUID, allowNull: false },
      purpose: { type: DataTypes.ENUM("verify_email", "reset_password", "delete_account"), allowNull: false },
      code_hash: { type: DataTypes.STRING(64), allowNull: false },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      consumed_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: "email_codes", timestamps: true, createdAt: "created_at", updatedAt: false }
  );
