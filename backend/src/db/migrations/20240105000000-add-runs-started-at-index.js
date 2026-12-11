"use strict";

// Supports /api/runs (keyset pagination) and /api/stats (per-user time-range scans).
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS runs_user_id_started_at_id_idx ON runs (user_id, started_at DESC, id DESC)"
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS runs_user_id_started_at_id_idx");
  },
};
