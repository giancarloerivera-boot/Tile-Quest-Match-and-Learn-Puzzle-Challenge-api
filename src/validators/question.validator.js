const { body, param } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');

const levelId = param('id')
  .isInt({ min: 1 }).withMessage('id must be a positive whole number')
  .toInt();
const questionId = param('questionId')
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

function textRule(isOptional) {
  const chain = body('question_text');            // question.question_text TEXT NOT NULL
  if (isOptional) chain.optional();
  return chain
    .exists().withMessage('question_text is required')
    .bail()
    .isString().withMessage('question_text must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 500 }).withMessage('question_text must be 3 to 500 characters long');
}

function choiceRules(isOptional) {
  const list = body('choices');
  if (isOptional) list.optional();
  return [
    list
      .exists().withMessage('choices is required')
      .bail()
      .isArray({ min: 2, max: 6 }).withMessage('choices must be a list of 2 to 6 items')
      .bail()
      .custom((choices) => choices.filter((c) => c && c.is_correct === true).length === 1)
      .withMessage('exactly one choice must be correct'),
    body('choices.*.choice_text')                  // choice.choice_text VARCHAR(255) NOT NULL
      .exists().withMessage('every choice needs a choice_text')
      .bail()
      .isString().withMessage('choice_text must be text')
      .bail()
      .trim()
      .isLength({ min: 1, max: 255 }).withMessage('choice_text must be 1 to 255 characters long'),
    body('choices.*.is_correct')
      .exists().withMessage('every choice needs is_correct')
      .bail()
      .custom((value) => typeof value === 'boolean').withMessage('is_correct must be true or false'),
  ];
}

const listRules = [levelId, ...pageRules, ...sortRules(['position', 'question_id'])];
const createRules = [levelId, textRule(false), ...choiceRules(false)];
const updateRules = [
  levelId, questionId, textRule(true), ...choiceRules(true),
  body().custom((value) => {
    const sent = Object.keys(value || {});
    if (!sent.some((key) => ['question_text', 'choices'].includes(key))) {
      throw new Error('send at least one of: question_text, choices');
    }
    return true;
  }),
];
const removeRules = [levelId, questionId];

module.exports = { listRules, createRules, updateRules, removeRules };