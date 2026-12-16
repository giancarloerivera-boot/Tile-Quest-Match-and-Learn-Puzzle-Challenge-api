jest.mock('../../src/repositories/gameplay.repository', () => ({
  findQuestion: jest.fn(),
  findSeat: jest.fn(),
  findChoice: jest.fn(),
  findAnswer: jest.fn(),
  countQuestions: jest.fn(),
  saveAnswer: jest.fn(),
}));
jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
}));

const gameplayRepository = require('../../src/repositories/gameplay.repository');
const sessionRepository = require('../../src/repositories/session.repository');
const gameplayService = require('../../src/services/gameplay.service');

describe('pointsFor', () => {
  const question = { time_limit: 20 };

  test('awards full points at zero elapsed time', () => {
    expect(gameplayService.pointsFor(question, true, 0)).toBe(1000);
  });

  test('awards 500 points exactly at the time limit', () => {
    expect(gameplayService.pointsFor(question, true, 20_000)).toBe(500);
  });

  test('uses the time-based formula halfway through the limit', () => {
    expect(gameplayService.pointsFor(question, true, 10_000)).toBe(750);
  });

  test('awards zero points for a wrong answer', () => {
    expect(gameplayService.pointsFor(question, false, 0)).toBe(0);
  });

  test('awards zero points one millisecond after the limit', () => {
    expect(gameplayService.pointsFor(question, true, 20_001)).toBe(0);
  });
});

describe('answer', () => {
  const user = { user_id: 7 };
  const data = { question_id: 12, choice_id: 23 };

  beforeEach(() => {
    jest.clearAllMocks();
    sessionRepository.findByCode.mockResolvedValue({
      session_id: 3,
      status: 'RUNNING',
      level_id: 4,
      current_position: 2,
    });
  });

  test('refuses a player who is not seated without saving an answer', async () => {
    gameplayRepository.findSeat.mockResolvedValue(null);

    await expect(gameplayService.answer('654321', data, user))
      .rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    expect(gameplayRepository.saveAnswer).not.toHaveBeenCalled();
  });

  test('returns ALREADY_ANSWERED when the player already answered', async () => {
    gameplayRepository.findSeat.mockResolvedValue({ seat_id: 9 });
    gameplayRepository.findQuestion.mockResolvedValue({ question_id: 12 });
    gameplayRepository.findChoice.mockResolvedValue({
      choice_id: 23,
      question_id: 12,
      is_correct: true,
    });
    gameplayRepository.findAnswer.mockResolvedValue({ answer_id: 31 });

    await expect(gameplayService.answer('654321', data, user))
      .rejects.toMatchObject({ status: 409, code: 'ALREADY_ANSWERED' });

    expect(gameplayRepository.saveAnswer).not.toHaveBeenCalled();
  });

  test('returns 400 when the choice belongs to another question', async () => {
    gameplayRepository.findSeat.mockResolvedValue({ seat_id: 9 });
    gameplayRepository.findQuestion.mockResolvedValue({ question_id: 12 });
    gameplayRepository.findChoice.mockResolvedValue({
      choice_id: 23,
      question_id: 99,
      is_correct: true,
    });

    await expect(gameplayService.answer('654321', data, user))
      .rejects.toMatchObject({ status: 400, code: 'CHOICE_NOT_IN_QUESTION' });

    expect(gameplayRepository.saveAnswer).not.toHaveBeenCalled();
  });
});
