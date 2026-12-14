'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('answer', {
      answer_id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      seat_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'seat', key: 'seat_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      question_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'question', key: 'question_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      choice_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'choice', key: 'choice_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      is_correct: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      elapsed_ms: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      points: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      answered_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.addConstraint('answer', {
      fields: ['seat_id', 'question_id'],
      type: 'unique',
      name: 'uq_answer_seat_question',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('answer');
  },
};
