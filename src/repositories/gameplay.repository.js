const { sequelize, GameSession, Level, Question, Choice, Seat, Answer, User } = require('../models');

async function countQuestions(levelId) {
  return Question.count({ where: { level_id: levelId } });
}

function findQuestion(levelId, position) {
  return Question.findOne({
    where: { level_id: levelId, position },
    include: [
      { model: Level, attributes: ['time_limit'] },
      { model: Choice, as: 'choices', attributes: ['choice_id', 'choice_text', 'is_correct'] },
    ],
  });
}

function findSeat(sessionId, userId) {
  return Seat.findOne({ where: { session_id: sessionId, user_id: userId } });
}

function findChoice(choiceId) {
  return Choice.findByPk(choiceId);
}

async function countAnswers(seatId) {
  return Answer.count({ where: { seat_id: seatId } });
}

function findAnswer(seatId, questionId) {
  return Answer.findOne({ where: { seat_id: seatId, question_id: questionId } });
}

async function saveAnswer({ seat, questionId, choiceId, isCorrect, elapsedMs, points, totalQuestions }) {
  return sequelize.transaction(async (transaction) => {
    await Answer.create({
      seat_id: seat.seat_id,
      question_id: questionId,
      choice_id: choiceId,
      is_correct: isCorrect,
      elapsed_ms: elapsedMs,
      points,
    }, { transaction });

    const score = Number(seat.score) + points;
    const answered = await Answer.count({ where: { seat_id: seat.seat_id }, transaction });
    await seat.update({
      score,
      completed: answered >= totalQuestions,
    }, { transaction });
    return { score, completed: answered >= totalQuestions };
  });
}

async function leaderboard(sessionId, limit) {
  const seats = await Seat.findAll({
    where: { session_id: sessionId },
    include: [{ model: User, attributes: ['school_id'] }],
    order: [['score', 'DESC'], ['nickname', 'ASC']],
    limit,
  });
  return seats.map((seat) => ({
    player_id: seat.seat_id,
    school_id: seat.User ? seat.User.school_id : null,
    nickname: seat.nickname,
    score: seat.score,
    completed: seat.completed,
  }));
}

async function closeSeatCompletion(sessionId, totalQuestions) {
  const seats = await Seat.findAll({ where: { session_id: sessionId } });
  for (const seat of seats) {
    const answered = await Answer.count({ where: { seat_id: seat.seat_id } });
    if (answered >= totalQuestions) await seat.update({ completed: true });
  }
}

module.exports = {
  countQuestions,
  findQuestion,
  findSeat,
  findChoice,
  countAnswers,
  findAnswer,
  saveAnswer,
  leaderboard,
  closeSeatCompletion,
};
