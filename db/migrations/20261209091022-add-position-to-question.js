'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Nullable: the Week 10 seeder inserts questions without a position.
    await queryInterface.addColumn('question', 'position', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    // Number the questions that already exist, per level, in the order they were made.
    await queryInterface.sequelize.query(`
      UPDATE question
      SET position = numbered.rn
      FROM (
        SELECT question_id,
               ROW_NUMBER() OVER (PARTITION BY level_id ORDER BY question_id) AS rn
        FROM question
      ) AS numbered
      WHERE question.question_id = numbered.question_id
    `);

    // Two questions of one level can never share a position. NULLs do not clash.
    await queryInterface.addConstraint('question', {
      fields: ['level_id', 'position'],
      type: 'unique',
      name: 'uq_question_level_position',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('question', 'uq_question_level_position');
    await queryInterface.removeColumn('question', 'position');
  },
};