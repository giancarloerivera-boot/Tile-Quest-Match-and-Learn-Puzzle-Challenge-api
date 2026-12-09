'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // The server-chosen file name. Null for levels without a picture.
    await queryInterface.addColumn('level', 'cover_picture', {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('level', 'cover_picture');
  },
};