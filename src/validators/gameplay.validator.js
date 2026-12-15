const { param, body, query } = require('express-validator');

const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/).withMessage('the join code must be six digits');

const answerRules = [
  codeParam,
  body('question_id').exists().withMessage('question_id is required').bail().isInt({ min: 1 }).withMessage('question_id must be a positive whole number').toInt(),
  body('choice_id').exists().withMessage('choice_id is required').bail().isInt({ min: 1 }).withMessage('choice_id must be a positive whole number').toInt(),
];

const leaderboardRules = [
  codeParam,
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be 1 to 100').toInt(),
];

module.exports = { codeParam, answerRules, leaderboardRules };
