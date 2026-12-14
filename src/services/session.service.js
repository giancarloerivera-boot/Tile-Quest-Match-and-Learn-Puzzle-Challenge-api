const sessionRepository = require('../repositories/session.repository');
const levelRepository = require('../repositories/level.repository');
const gameplayRepository = require('../repositories/gameplay.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

// The server makes the code: six digits, 100000 to 999999, so it never starts with 0.
function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game has the code ${code}.`);
  return session;
}

// A host may start a game on a level they own. level_id is optional.
async function create(data, user) {
  if (data.level_id) {
    const level = await levelRepository.findById(data.level_id);
    if (!level) throw notFound('LEVEL_NOT_FOUND', `No level has the id ${data.level_id}.`);
    if (level.host_id !== user.user_id && user.role !== 'ADMIN') {
      throw forbidden('This level belongs to another host.');
    }
  }
  const fields = { host_id: user.user_id, level_id: data.level_id || null, started_at: new Date() };
  if (data.max_players) fields.max_players = data.max_players;

  // A random code can already be in use. UNIQUE on session_code tells us, and we try again.
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({ ...fields, session_code: randomCode() });
    } catch (error) {
      if (constraintOf(error) !== 'game_session_session_code_key') throw error;
    }
  }
  throw new Error('Could not find a free join code after 5 attempts.');
}

// Rule: only the host of that game (or an admin) may change its status.
async function changeStatus(code, changes, user) {
  const session = await findOrFail(code);
  if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
    throw forbidden('This game belongs to another host.');
  }
  // Rule (409): a game that has ended cannot change again, and cannot be reopened.
  if (session.status === 'CLOSED') {
    throw conflict('SESSION_ENDED', 'This game has ended and cannot be changed.');
  }
  if (changes.status) {
    if (changes.status === session.status) {
      throw conflict('STATUS_UNCHANGED', `This game is already ${changes.status}.`);
    }

    const allowed = { OPEN: ['RUNNING', 'CLOSED'], RUNNING: ['CLOSED'] };
    if (!(allowed[session.status] || []).includes(changes.status)) {
      throw conflict(
        'INVALID_STATUS_CHANGE',
        `A game cannot go from ${session.status} to ${changes.status}.`
      );
    }

    if (changes.status === 'RUNNING') {
      if (!session.level_id) throw conflict('NO_LEVEL', 'Start the game on a level with questions.');
      const total = await gameplayRepository.countQuestions(session.level_id);
      if (total === 0) throw conflict('NO_QUESTIONS', 'This level has no questions.');
      return sessionRepository.update(session, {
        status: 'RUNNING',
        current_position: 1,
        question_started_at: new Date(),
        ended_at: null,
      });
    }
    if (changes.status === 'CLOSED') {
      if (session.level_id) {
        const total = await gameplayRepository.countQuestions(session.level_id);
        await gameplayRepository.closeSeatCompletion(session.session_id, total);
      }
      return sessionRepository.update(session, {
        status: 'CLOSED',
        ended_at: new Date(),
      });
    }
    return sessionRepository.update(session, { status: changes.status, ended_at: null });
  }

  if (changes.current_position !== undefined) {
    if (session.status !== 'RUNNING') throw conflict('GAME_NOT_RUNNING', 'This game is not running.');
    if (!session.level_id) throw conflict('NO_LEVEL', 'This game has no question level.');
    const total = await gameplayRepository.countQuestions(session.level_id);
    if (session.current_position >= total) throw conflict('NO_MORE_QUESTIONS', 'There are no more questions.');
    if (changes.current_position !== session.current_position + 1) {
      throw conflict('NOT_NEXT_QUESTION', 'current_position must be the next question.');
    }
    return sessionRepository.update(session, {
      current_position: changes.current_position,
      question_started_at: new Date(),
    });
  }

  throw new Error('No status or current_position change was supplied.');
}

module.exports = { findOrFail, create, changeStatus };