const gameplayRepository = require('../repositories/gameplay.repository');
const sessionRepository = require('../repositories/session.repository');
const { notFound, forbidden, conflict, badRequest } = require('../errors/app-error');
function pointsFor(question, isCorrect, elapsedMs) {
  if (!isCorrect) return 0;
  const limitSeconds = question.time_limit || 20;
  const limitMs = limitSeconds * 1000;
  if (elapsedMs >= limitMs) return 0;
  return Math.round(1000 * (1 - elapsedMs / (2 * limitMs)));
}

async function findSession(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game has the code ${code}.`);
  return session;
}

async function getQuestion(code, user) {
  const session = await findSession(code);
  if (session.status !== 'RUNNING') throw conflict('GAME_NOT_RUNNING', 'This game is not running.');
  if (!session.level_id) throw conflict('NO_LEVEL', 'This game has no question level.');

  const question = await gameplayRepository.findQuestion(session.level_id, session.current_position);
  if (!question) throw notFound('QUESTION_NOT_FOUND', 'There is no question at the current position.');
  return {
    question_id: question.question_id,
    position: question.position,
    question_text: question.question_text,
    choices: question.choices.map((choice) => ({
      choice_id: choice.choice_id,
      choice_text: choice.choice_text,
    })),
  };
}

async function answer(code, data, user) {
  const session = await findSession(code);
  if (session.status !== 'RUNNING') throw conflict('GAME_NOT_RUNNING', 'This game is not running.');

  const seat = await gameplayRepository.findSeat(session.session_id, user.user_id);
  if (!seat) throw forbidden('You are not seated in this game.');
  if (!session.level_id) throw conflict('NO_LEVEL', 'This game has no question level.');

  const question = await gameplayRepository.findQuestion(session.level_id, session.current_position);
  if (!question) throw conflict('NO_MORE_QUESTIONS', 'There are no more questions.');
  if (Number(data.question_id) !== question.question_id) {
    throw conflict('NOT_CURRENT_QUESTION', 'You must answer the current question.');
  }

  const choice = await gameplayRepository.findChoice(data.choice_id);
  if (!choice || choice.question_id !== question.question_id) {
    throw badRequest('CHOICE_NOT_IN_QUESTION', 'choice_id does not belong to the current question');
  }

  if (await gameplayRepository.findAnswer(seat.seat_id, question.question_id)) {
    throw conflict('ALREADY_ANSWERED', 'This player already answered this question.');
  }

  const elapsedMs = session.question_started_at
    ? Math.max(0, Date.now() - new Date(session.question_started_at).getTime())
    : 0;
  const isCorrect = choice.is_correct;
  const points = pointsFor({
    time_limit: question.Level ? question.Level.time_limit : null,
  }, isCorrect, elapsedMs);
  const totalQuestions = await gameplayRepository.countQuestions(session.level_id);

  const result = await gameplayRepository.saveAnswer({
    seat,
    questionId: question.question_id,
    choiceId: choice.choice_id,
    isCorrect,
    elapsedMs,
    points,
    totalQuestions,
  });

  return {
    question_id: question.question_id,
    choice_id: choice.choice_id,
    is_correct: isCorrect,
    elapsed_ms: elapsedMs,
    points,
    score: result.score,
    completed: result.completed,
  };
}

async function leaderboard(code, limit) {
  const session = await findSession(code);
  const rows = await gameplayRepository.leaderboard(session.session_id, limit);
  let rank = 0;
  let previous = null;
  let seen = 0;
  return rows.map((row) => {
    if (row.completed) {
      seen += 1;
      if (row.score !== previous) rank = seen;
      previous = row.score;
    }
    return { ...row, rank: row.completed ? rank : null };
  });
}

module.exports = { pointsFor, getQuestion, answer, leaderboard };
