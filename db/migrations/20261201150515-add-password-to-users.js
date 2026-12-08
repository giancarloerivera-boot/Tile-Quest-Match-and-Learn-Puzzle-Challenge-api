'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // bcrypt makes a 60-character hash. Null for accounts that have no password yet.
    await queryInterface.addColumn('users', 'password_hash', {
      type: Sequelize.STRING(60),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('users', 'password_hash');
  },
};