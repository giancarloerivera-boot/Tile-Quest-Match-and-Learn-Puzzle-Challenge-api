'use strict';

// Demo answers for the seeded finished game 482915 (TileNinja, QuizWhiz, NewbieNora).
// Every player answers both questions of the first level that has questions.
// Seats, questions and choices are found by code and position, never by fixed ids.
// Running it again changes nothing: a (seat, question) pair that exists is skipped.
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      INSERT INTO answer (seat_id, question_id, choice_id, is_correct, elapsed_ms, points, answered_at)
      SELECT s.seat_id,
             q.question_id,
             c.choice_id,
             c.is_correct,
             4000 + s.seat_id * 1500 AS elapsed_ms,
             CASE WHEN c.is_correct
                  THEN ROUND(1000 * (1 - (4000 + s.seat_id * 1500) / (2 * 20000.0)))
                  ELSE 0 END AS points,
             NOW()
        FROM seat s
        JOIN game_session gs ON gs.session_id = s.session_id AND gs.session_code = '482915'
        CROSS JOIN (
          SELECT question_id FROM question
           WHERE level_id = (SELECT MIN(level_id) FROM question)
        ) q
        CROSS JOIN LATERAL (
          SELECT choice_id, is_correct FROM choice
           WHERE question_id = q.question_id
             AND is_correct = (s.seat_id % 3 <> 0 OR q.question_id % 2 = 0)
           ORDER BY choice_id
           LIMIT 1
        ) c
       WHERE NOT EXISTS (
         SELECT 1 FROM answer a WHERE a.seat_id = s.seat_id AND a.question_id = q.question_id
       )
       ORDER BY s.seat_id, q.question_id
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      DELETE FROM answer
       WHERE seat_id IN (
         SELECT s.seat_id FROM seat s
           JOIN game_session gs ON gs.session_id = s.session_id
          WHERE gs.session_code = '482915'
       )
    `);
  },
};