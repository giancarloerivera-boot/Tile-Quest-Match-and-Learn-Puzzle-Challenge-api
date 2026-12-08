'use strict';

const password = require('../../src/security/password');

module.exports = {
  async up(queryInterface) {
    const hash = await password.hash('User1234');   // put your own demo password here
    // Only accounts that have no password yet. Running the seeder again changes nothing.
    await queryInterface.bulkUpdate('users', { password_hash: hash }, { password_hash: null });
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('users', { password_hash: null }, {});
  },
};