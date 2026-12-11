const { DataTypes } = require("sequelize");

// Only the sha256 hash of the opaque refresh token is stored.
module.exports = (sequelize) =>
  sequelize.define(
    "RefreshToken",
    {
      id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
      user_id: { type: DataTypes.UUID, allowNull: false },
      token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      revoked_at: { type: DataTypes.DATE, allowNull: true },
      replaced_by_id: { type: DataTypes.UUID, allowNull: true },
      user_agent: { type: DataTypes.STRING(512), allowNull: true },
    },
    { tableName: "refresh_tokens", timestamps: true, createdAt: "created_at", updatedAt: false }
  );
