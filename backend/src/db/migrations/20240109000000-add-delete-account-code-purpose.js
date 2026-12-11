"use strict";

// Adds the 'delete_account' purpose used by the web account-deletion flow.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`ALTER TYPE "enum_email_codes_purpose" ADD VALUE IF NOT EXISTS 'delete_account'`);
  },

  async down(queryInterface) {
    // Enum values cannot be dropped in PostgreSQL; only the rows using it are removed.
    await queryInterface.sequelize.query(`DELETE FROM email_codes WHERE purpose::text = 'delete_account'`);
  },
};
