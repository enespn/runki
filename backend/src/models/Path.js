const { DataTypes } = require("sequelize");

// All distances are in METERS.
module.exports = (sequelize) =>
  sequelize.define(
    "Path",
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      user_id: { type: DataTypes.UUID, allowNull: false },
      name: { type: DataTypes.STRING, allowNull: false },
      start_label: { type: DataTypes.STRING(120), allowNull: true },
      end_label: { type: DataTypes.STRING(120), allowNull: true },
      start_lat: { type: DataTypes.DOUBLE, allowNull: false },
      start_lng: { type: DataTypes.DOUBLE, allowNull: false },
      end_lat: { type: DataTypes.DOUBLE, allowNull: false },
      end_lng: { type: DataTypes.DOUBLE, allowNull: false },
      current_lat: { type: DataTypes.DOUBLE, allowNull: false },
      current_lng: { type: DataTypes.DOUBLE, allowNull: false },
      completed_distance: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
      total_distance: { type: DataTypes.DOUBLE, allowNull: false },
      completed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      completed_at: { type: DataTypes.DATE, allowNull: true },
    },
    {
      tableName: "paths",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
