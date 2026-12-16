const { sequelize } = require('../models');
const questionRepository = require('../repositories/question.repository');
const levelService = require('./level.service');
const { notFound, conflict, badRequest } = require('../errors/app-error');

// Rule: only the level's owner (or an admin) touches its questions. levelService.get answers
// 404 for a missing level and 403 for another host's level.
function ownLevel(levelId, user) {
  return levelService.get(levelId, user);
}
// Rule: a level that a game already uses is frozen. Changing it would change a game in progress.
async function assertNotFrozen(levelId) {
  if (await questionRepository.levelIsUsed(levelId)) {
    throw conflict('LEVEL_FROZEN', 'A game already uses this level, so its questions cannot change.');
  }
}
async function findOrFail(levelId, questionId) {
  const question = await questionRepository.findInLevel(levelId, questionId);
  if (!question) throw notFound('QUESTION_NOT_FOUND', `Level ${levelId} has no question ${questionId}.`);
  return question;
}
// question.answer keeps a copy of the correct choice's text, so the older code still works.
const correctText = (choices) => choices.find((c) => c.is_correct).choice_text;

async function list(levelId, user, options) {
  await ownLevel(levelId, user);
  return questionRepository.search({ levelId, ...options });
}

// A question and its choices are saved all-or-nothing. The server sets the position.
async function create(levelId, data, user) {
  await ownLevel(levelId, user);
  await assertNotFrozen(levelId);
  const correctChoiceCount = Array.isArray(data.choices)
    ? data.choices.filter((choice) => choice && choice.is_correct === true).length
    : 0;
  if (correctChoiceCount !== 1) {
    throw badRequest('INVALID_CHOICES', 'Exactly one choice must have is_correct set to true.');
  }
  return sequelize.transaction(async (t) => {
    const position = (await questionRepository.maxPosition(levelId, t)) + 1;
    const question = await questionRepository.createQuestion({
      level_id: levelId,
      question_text: data.question_text,
      answer: correctText(data.choices),
      position,
    }, t);
    await questionRepository.addChoices(question.question_id, data.choices, t);
    return questionRepository.findInLevel(levelId, question.question_id, { transaction: t });
  });
}

async function update(levelId, questionId, changes, user) {
  await ownLevel(levelId, user);
  const question = await findOrFail(levelId, questionId);
  await assertNotFrozen(levelId);
  return sequelize.transaction(async (t) => {
    const fields = {};
    if (changes.question_text !== undefined) fields.question_text = changes.question_text;
    if (changes.choices) {
      fields.answer = correctText(changes.choices);
      await questionRepository.replaceChoices(question.question_id, changes.choices, t);
    }
    if (Object.keys(fields).length > 0) await questionRepository.updateQuestion(question, fields, t);
    return questionRepository.findInLevel(levelId, questionId, { transaction: t });
  });
}

async function remove(levelId, questionId, user) {
  await ownLevel(levelId, user);
  const question = await findOrFail(levelId, questionId);
  await assertNotFrozen(levelId);
  await sequelize.transaction(async (t) => {
    await questionRepository.destroyQuestion(question, t);
    await questionRepository.renumber(levelId, t);
  });
}

module.exports = { list, create, update, remove };