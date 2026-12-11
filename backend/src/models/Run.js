const { DataTypes } = require("sequelize");

// distance: METERS (actual run distance, unclamped). duration: SECONDS (active time, pauses excluded).
module.exports = (sequelize) =>
  sequelize.define(
    "Run",
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      path_id: { type: DataTypes.INTEGER, allowNull: false },
      client_id: { type: DataTypes.UUID, allowNull: true },
      user_id: { type: DataTypes.UUID, allowNull: false },
      distance: { type: DataTypes.DOUBLE, allowNull: false },
      duration: { type: DataTypes.DOUBLE, allowNull: false },
      started_at: { type: DataTypes.DATE, allowNull: false },
      ended_at: { type: DataTypes.DATE, allowNull: false },
    },
    {
      tableName: "runs",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
