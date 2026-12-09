const { Op } = require('sequelize');
const { Level } = require('../models');
const { toOffset } = require('../utils/paginate');

// One query for the page and the total. A host sees their own levels (hostId is set);
// an admin sees all (hostId is null). The search word is bound as a value, never joined into SQL.
function search({ hostId, q, sort = 'level_id', order = 'asc', page, limit }) {
  const where = {};
  if (hostId) where.host_id = hostId;
  if (q) where.difficulty = { [Op.iLike]: `%${q.replace(/[%_\\]/g, '\\$&')}%` };
  return Level.findAndCountAll({
    where,
    order: [[sort, order.toUpperCase()]],   // sort was checked against an allow-list
    ...toOffset({ page, limit }),
  });
}
function findById(id) {
  return Level.findByPk(id); // a row, or null
}
function findByIdWithQuestions(id) {
  const { Question, Choice } = require('../models');
  return Level.findByPk(id, {
    include: [{
      model: Question,
      as: 'questions',
      include: [{ model: Choice, as: 'choices' }],
      order: [['position', 'ASC'], [{ model: Choice, as: 'choices' }, 'choice_id', 'ASC']],
    }],
  });
}
function create(data) {
  return Level.create(data);
}
function update(level, changes) {
  return level.update(changes);
}
function remove(level) {
  return level.destroy();
}

module.exports = { search, findById, findByIdWithQuestions, create, update, remove };