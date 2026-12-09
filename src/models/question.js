module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Question',
    {
      question_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      level_id: { type: DataTypes.INTEGER, allowNull: false },
      question_text: { type: DataTypes.TEXT, allowNull: false },
      answer: { type: DataTypes.STRING(255), allowNull: false },   // a copy of the correct choice's text
      position: { type: DataTypes.INTEGER },                       // set by the server, 1, 2, 3 ...
    },
    { tableName: 'question', timestamps: false }
  );