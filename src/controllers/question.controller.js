const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const { envelope } = require('../utils/paginate');

// A host sees is_correct, because only the owner (or an admin) reaches these routes.
function toJson(question) {
  return {
    id: question.question_id,
    level_id: question.level_id,
    position: question.position,
    question_text: question.question_text,
    choices: (question.choices || []).map((c) => ({
      id: c.choice_id,
      choice_text: c.choice_text,
      is_correct: c.is_correct,
    })),
  };
}

async function list(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { page = 1, limit = 10, sort, order } = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionService.list(id, req.user, { page, limit, sort, order });
  res.status(200).json(envelope(rows.map(toJson), count, { page, limit }));
}
async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.create(id, data, req.user);
  res.status(201).json(toJson(question));
}
async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const question = await questionService.update(id, questionId, changes, req.user);
  res.status(200).json(toJson(question));
}
async function remove(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.remove(id, questionId, req.user);
  res.status(204).end();
}

module.exports = { list, create, update, remove };