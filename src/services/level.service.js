const levelRepository = require('../repositories/level.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');

async function findOrFail(id) {
  const level = await levelRepository.findById(id);
  if (!level) throw notFound('LEVEL_NOT_FOUND', `No level has the id ${id}.`);
  return level;
}
function isOwner(level, user) {
  return level.host_id === user.user_id || user.role === 'ADMIN';
}

// Rule: a host sees their own levels. An admin sees every level.
function list(user, options) {
  return levelRepository.search({
    ...options,
    hostId: user.role === 'ADMIN' ? null : user.user_id,
  });
}
// Rule: a level can be read only by its owner or an admin.
async function get(id, user, options = {}) {
  const level = await findOrFail(id);
  if (!isOwner(level, user)) throw forbidden('This level belongs to another host.');
  if (options.include === 'questions') {
    const included = await levelRepository.findByIdWithQuestions(id);
    return included;
  }
  return level;
}
// Rule: the owner is the caller. A client can never choose host_id.
function create(data, user) {
  return levelRepository.create({ ...data, host_id: user.user_id });
}
// Rule: only the owner (or an admin) may change or delete a level.
async function update(id, changes, user) {
  const level = await findOrFail(id);
  if (!isOwner(level, user)) throw forbidden('This level belongs to another host.');
  return levelRepository.update(level, changes);
}
async function remove(id, user) {
  const level = await findOrFail(id);
  if (!isOwner(level, user)) throw forbidden('This level belongs to another host.');
  try {
    await levelRepository.remove(level);
  } catch (error) {
    // ON DELETE RESTRICT: PostgreSQL answers with code 23001 when a game still uses this level.
    if (error.parent && error.parent.code === '23001') {
      throw conflict('LEVEL_IN_USE', 'This level is used by a game and cannot be deleted.');
    }
    throw error;
  }
}
// Rule: only the owner (or an admin) may set a level's picture.
async function setCover(id, filename, user) {
  const level = await findOrFail(id);
  if (!isOwner(level, user)) throw forbidden('This level belongs to another host.');
  return levelRepository.update(level, { cover_picture: filename });
}

module.exports = { list, get, create, update, remove, setCover };