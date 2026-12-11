"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("paths", "start_label", { type: Sequelize.STRING(120), allowNull: true });
    await queryInterface.addColumn("paths", "end_label", { type: Sequelize.STRING(120), allowNull: true });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("paths", "end_label");
    await queryInterface.removeColumn("paths", "start_label");
  },
};
