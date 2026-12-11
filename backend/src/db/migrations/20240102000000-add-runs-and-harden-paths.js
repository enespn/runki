"use strict";

// Distances in METERS, durations in SECONDS.
module.exports = {
  async up(queryInterface, Sequelize) {
    const q = queryInterface.sequelize;
    await q.transaction(async (transaction) => {
      // Dev data may contain incomplete rows from the old schema; they cannot satisfy NOT NULL.
      await q.query(
        `DELETE FROM paths WHERE user_id IS NULL OR name IS NULL OR start_lat IS NULL OR start_lng IS NULL
         OR end_lat IS NULL OR end_lng IS NULL OR current_lat IS NULL OR current_lng IS NULL
         OR completed_distance IS NULL OR total_distance IS NULL OR completed IS NULL`,
        { transaction }
      );

      const notNull = (type, extra = {}) => ({ type, allowNull: false, ...extra });
      const cols = {
        user_id: notNull(Sequelize.STRING),
        name: notNull(Sequelize.STRING),
        start_lat: notNull(Sequelize.DOUBLE),
        start_lng: notNull(Sequelize.DOUBLE),
        end_lat: notNull(Sequelize.DOUBLE),
        end_lng: notNull(Sequelize.DOUBLE),
        current_lat: notNull(Sequelize.DOUBLE),
        current_lng: notNull(Sequelize.DOUBLE),
        completed_distance: notNull(Sequelize.DOUBLE, { defaultValue: 0 }),
        total_distance: notNull(Sequelize.DOUBLE),
        completed: notNull(Sequelize.BOOLEAN, { defaultValue: false }),
      };
      for (const [name, def] of Object.entries(cols)) {
        await queryInterface.changeColumn("paths", name, def, { transaction });
      }

      await queryInterface.addColumn(
        "paths",
        "completed_at",
        { type: Sequelize.DATE, allowNull: true },
        { transaction }
      );

      // user_id FK: SET NULL is incompatible with NOT NULL -> CASCADE.
      await queryInterface.removeConstraint("paths", "paths_user_id_fkey", { transaction });
      await queryInterface.addConstraint("paths", {
        fields: ["user_id"],
        type: "foreign key",
        name: "paths_user_id_fkey",
        references: { table: "users", field: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        transaction,
      });
      await queryInterface.addIndex("paths", ["user_id"], { name: "paths_user_id_idx", transaction });

      await queryInterface.createTable(
        "runs",
        {
          id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
          path_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: "paths", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "CASCADE",
          },
          user_id: {
            type: Sequelize.STRING,
            allowNull: false,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "CASCADE",
          },
          distance: { type: Sequelize.DOUBLE, allowNull: false },
          duration: { type: Sequelize.DOUBLE, allowNull: false },
          started_at: { type: Sequelize.DATE, allowNull: false },
          ended_at: { type: Sequelize.DATE, allowNull: false },
          created_at: { type: Sequelize.DATE, allowNull: false },
          updated_at: { type: Sequelize.DATE, allowNull: false },
        },
        { transaction }
      );
      await queryInterface.addIndex("runs", ["path_id", "started_at"], {
        name: "runs_path_id_started_at_idx",
        transaction,
      });
      await queryInterface.addIndex("runs", ["user_id"], { name: "runs_user_id_idx", transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("runs");
    await queryInterface.removeIndex("paths", "paths_user_id_idx");
    await queryInterface.removeColumn("paths", "completed_at");
  },
};
