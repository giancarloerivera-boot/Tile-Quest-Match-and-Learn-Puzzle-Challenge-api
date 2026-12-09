const { Question, Choice, GameSession } = require('../models');
const { toOffset } = require('../utils/paginate');

const withChoices = [{ model: Choice, as: 'choices' }];
const choicesInOrder = [{ model: Choice, as: 'choices' }, 'choice_id', 'ASC'];

// One page of a level's questions, each with its choices, plus the total.
function search({ levelId, sort = 'position', order = 'asc', page, limit }) {
  return Question.findAndCountAll({
    where: { level_id: levelId },
    include: withChoices,
    distinct: true,                              // count questions, not question-choice rows
    order: [[sort, order.toUpperCase()], choicesInOrder],
    ...toOffset({ page, limit }),
  });
}
function findInLevel(levelId, questionId, options = {}) {
  return Question.findOne({
    where: { question_id: questionId, level_id: levelId },
    include: withChoices,
    order: [choicesInOrder],
    ...options,
  });
}
// A game that points at this level freezes its questions.
async function levelIsUsed(levelId) {
  return (await GameSession.count({ where: { level_id: levelId } })) > 0;
}
async function maxPosition(levelId, t) {
  return (await Question.max('position', { where: { level_id: levelId }, transaction: t })) || 0;
}
function createQuestion(data, t) {
  return Question.create(data, { transaction: t });
}
function updateQuestion(question, fields, t) {
  return question.update(fields, { transaction: t });
}
function addChoices(questionId, choices, t) {
  return Choice.bulkCreate(
    choices.map((c) => ({ question_id: questionId, choice_text: c.choice_text, is_correct: c.is_correct })),
    { transaction: t }
  );
}
// Delete first, then insert: the database allows only one correct choice per question.
async function replaceChoices(questionId, choices, t) {
  await Choice.destroy({ where: { question_id: questionId }, transaction: t });
  return addChoices(questionId, choices, t);
}
function destroyQuestion(question, t) {
  return question.destroy({ transaction: t });   // its choices go with it (ON DELETE CASCADE)
}
// After a delete, close the gap so positions stay 1, 2, 3 ...
async function renumber(levelId, t) {
  const rows = await Question.findAll({
    where: { level_id: levelId }, order: [['position', 'ASC']], transaction: t,
  });
  for (let i = 0; i < rows.length; i += 1) {
    if (rows[i].position !== i + 1) await rows[i].update({ position: i + 1 }, { transaction: t });
  }
}

module.exports = {
  search, findInLevel, levelIsUsed, maxPosition,
  createQuestion, updateQuestion, addChoices, replaceChoices, destroyQuestion, renumber,
};