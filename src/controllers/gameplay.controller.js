const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');

async function getQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  res.status(200).json(await gameplayService.getQuestion(code, req.user));
}

async function answer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  res.status(201).json(await gameplayService.answer(code, data, req.user));
}

async function leaderboard(req, res) {
  const { code, limit } = matchedData(req);
  const rows = await gameplayService.leaderboard(code, limit || 10);
  res.status(200).json({ data: rows, meta: { limit: limit || 10, total: rows.length } });
}

module.exports = { getQuestion, answer, leaderboard };
