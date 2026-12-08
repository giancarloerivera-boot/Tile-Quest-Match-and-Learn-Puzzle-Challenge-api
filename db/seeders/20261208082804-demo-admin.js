'use strict';

const password = require('../../src/security/password');

module.exports = {
  async up(queryInterface) {
    // This seeder hashes its own password. It runs after demo-passwords, so that seeder
    // would not reach this account.
    const hash = await password.hash('User1234');   // the same demo password as before
    await queryInterface.bulkInsert('users', [
      {
        school_id: '2099-0005',
        full_name: 'Demo Admin',
        email: 'admin1@tilequest.test',
        role: 'ADMIN',
        password_hash: hash,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { school_id: '2099-0005' });
  },
};