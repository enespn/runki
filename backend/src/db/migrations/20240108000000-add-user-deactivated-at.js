"use strict";

// Soft delete for accounts: DELETE /api/me sets deactivated_at instead of removing the row.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query("ALTER TABLE users ADD COLUMN deactivated_at TIMESTAMPTZ NULL");
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("ALTER TABLE users DROP COLUMN deactivated_at");
  },
};
