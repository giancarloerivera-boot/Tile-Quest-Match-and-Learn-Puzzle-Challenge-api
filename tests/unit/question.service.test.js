jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/repositories/question.repository', () => ({
  levelIsUsed: jest.fn(),
  maxPosition: jest.fn(),
  createQuestion: jest.fn(),
  addChoices: jest.fn(),
  findInLevel: jest.fn(),
}));
jest.mock('../../src/services/level.service', () => ({
  get: jest.fn(),
}));

const { sequelize } = require('../../src/models');
const questionRepository = require('../../src/repositories/question.repository');
const levelService = require('../../src/services/level.service');
const questionService = require('../../src/services/question.service');

beforeEach(() => {
  jest.clearAllMocks();
  levelService.get.mockResolvedValue({ level_id: 4, host_id: 7 });
  questionRepository.levelIsUsed.mockResolvedValue(false);
  questionRepository.maxPosition.mockResolvedValue(0);
  questionRepository.createQuestion.mockResolvedValue({ question_id: 12 });
  questionRepository.addChoices.mockResolvedValue([]);
  questionRepository.findInLevel.mockResolvedValue({ question_id: 12 });
  sequelize.transaction.mockImplementation((callback) => callback({}));
});

test('rejects two correct choices with 400 without saving the question or choices', async () => {
  const data = {
    question_text: 'Which option is correct?',
    choices: [
      { choice_text: 'First correct option', is_correct: true },
      { choice_text: 'Second correct option', is_correct: true },
      { choice_text: 'Incorrect option', is_correct: false },
    ],
  };
  let error;

  try {
    await questionService.create(4, data, { user_id: 7, role: 'HOST' });
  } catch (caught) {
    error = caught;
  }

  expect(error).toMatchObject({ status: 400 });
  expect(questionRepository.createQuestion).not.toHaveBeenCalled();
  expect(questionRepository.addChoices).not.toHaveBeenCalled();
});
