"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("runs", "client_id", { type: Sequelize.UUID, allowNull: true });
    await queryInterface.addIndex("runs", ["user_id", "client_id"], {
      name: "runs_user_id_client_id_unique",
      unique: true,
      where: { client_id: { [Sequelize.Op.ne]: null } },
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("runs", "runs_user_id_client_id_unique");
    await queryInterface.removeColumn("runs", "client_id");
  },
};
