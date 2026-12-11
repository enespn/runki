const { DataTypes } = require("sequelize");

module.exports = (sequelize) =>
  sequelize.define(
    "User",
    {
      id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
      google_sub: { type: DataTypes.STRING, allowNull: true, unique: true },
      // Always stored trimmed + lower-case (see beforeValidate hook).
      email: { type: DataTypes.STRING, allowNull: false, unique: true },
      // bcrypt hash. NEVER expose: serializers pick public fields explicitly.
      password_hash: { type: DataTypes.TEXT, allowNull: true },
      email_verified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      name: { type: DataTypes.STRING, allowNull: false },
      avatar_url: { type: DataTypes.TEXT, allowNull: true },
      // Soft delete: set by DELETE /api/me. Re-activation = set back to NULL (DB only for now).
      deactivated_at: { type: DataTypes.DATE, allowNull: true },
      role: { type: DataTypes.ENUM("user", "admin"), allowNull: false, defaultValue: "user" },
    },
    {
      tableName: "users",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      hooks: {
        beforeValidate: (user) => {
          if (typeof user.email === "string") user.email = user.email.trim().toLowerCase();
        },
      },
    }
  );
