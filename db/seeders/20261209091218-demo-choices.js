'use strict';

module.exports = {
  async up(queryInterface) {
    const { sequelize } = queryInterface;

    // 1. Number every question that has no position yet, per level.
    await sequelize.query(`
      UPDATE question
      SET position = numbered.rn
      FROM (
        SELECT question_id,
               ROW_NUMBER() OVER (PARTITION BY level_id ORDER BY question_id) AS rn
        FROM question
        WHERE position IS NULL
      ) AS numbered
      WHERE question.question_id = numbered.question_id
    `);

    // 2. A question with no choices gets its stored answer as the one correct choice.
    await sequelize.query(`
      INSERT INTO choice (question_id, choice_text, is_correct)
      SELECT q.question_id, q.answer, true
      FROM question q
      WHERE NOT EXISTS (SELECT 1 FROM choice c WHERE c.question_id = q.question_id)
    `);

    // 3. ...and two wrong ones. Replace these placeholders with real wrong answers later.
    await sequelize.query(`
      INSERT INTO choice (question_id, choice_text, is_correct)
      SELECT q.question_id, 'Wrong answer ' || n, false
      FROM question q
      CROSS JOIN generate_series(1, 2) AS n
      WHERE (SELECT COUNT(*) FROM choice c WHERE c.question_id = q.question_id) = 1
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DELETE FROM choice');
  },
};