'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('choice', {
      choice_id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      question_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'question', key: 'question_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'The question this choice belongs to',
      },
      choice_text: { type: Sequelize.STRING(255), allowNull: false, comment: 'Text shown to the player' },
      is_correct: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
    });

    // The database itself refuses a second correct choice for the same question.
    await queryInterface.sequelize.query(
      'CREATE UNIQUE INDEX uq_choice_one_correct ON choice (question_id) WHERE is_correct'
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('choice');
  },
};