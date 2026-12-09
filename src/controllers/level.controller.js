const fs = require('fs');
const { matchedData } = require('express-validator');
const levelService = require('../services/level.service');
const { envelope } = require('../utils/paginate');

// What a client is allowed to see of a level.
function toJson(level) {
  return {
    id: level.level_id,
    level_number: level.level_number,
    difficulty: level.difficulty,
    tile_count: level.tile_count,
    time_limit: level.time_limit,
    host_id: level.host_id,
    cover_url: level.cover_picture ? `/uploads/covers/${level.cover_picture}` : null,
  };
}

async function list(req, res) {
  const { page = 1, limit = 10, sort, order, q } = matchedData(req, { locations: ['query'] });
  const { rows, count } = await levelService.list(req.user, { page, limit, sort, order, q });
  res.status(200).json(envelope(rows.map(toJson), count, { page, limit }));
}
async function get(req, res) {
  const { id } = matchedData(req);
  const level = await levelService.get(id, req.user);
  res.status(200).json(toJson(level));
}
async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] }); // only fields that passed a rule
  const level = await levelService.create(data, req.user);
  res.status(201).json(toJson(level));
}
async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const level = await levelService.update(id, changes, req.user);
  res.status(200).json(toJson(level));
}
async function remove(req, res) {
  const { id } = matchedData(req);
  await levelService.remove(id, req.user);
  res.status(204).end();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  try {
    const level = await levelService.setCover(id, req.file.filename, req.user);
    res.status(200).json(toJson(level));
  } catch (error) {
    // The file is already on disk when the rules say no. Do not keep a picture nobody may own.
    await fs.promises.unlink(req.file.path).catch(() => {});
    throw error;
  }
}

module.exports = { list, get, create, update, remove, uploadCover };