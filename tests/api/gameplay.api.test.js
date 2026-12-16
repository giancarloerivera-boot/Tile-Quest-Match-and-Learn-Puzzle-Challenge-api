const { randomInt } = require('crypto');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let hostAuthorization;
let playerAuthorization;
let unseatedPlayerAuthorization;
const usedLevelNumbers = new Set();

beforeAll(async () => {
  hostAuthorization = await bearer('2099-0001');
  playerAuthorization = await bearer('2099-0002');
  unseatedPlayerAuthorization = await bearer('2099-0004');
});

function newLevelNumber() {
  let levelNumber;
  do {
    levelNumber = randomInt(11, 1000);
  } while (usedLevelNumbers.has(levelNumber));
  usedLevelNumbers.add(levelNumber);
  return levelNumber;
}

async function createPlayableSession() {
  const levelNumber = newLevelNumber();
  const levelResponse = await request(app)
    .post('/api/v1/levels')
    .set('Authorization', hostAuthorization)
    .send({
      level_number: levelNumber,
      difficulty: 'Easy',
      tile_count: 12,
      time_limit: 30,
    });
  expect(levelResponse.status).toBe(201);

  const questionResponse = await request(app)
    .post(`/api/v1/levels/${levelResponse.body.id}/questions`)
    .set('Authorization', hostAuthorization)
    .send({
      question_text: `Gameplay question for level ${levelNumber}?`,
      choices: [
        { choice_text: `Correct answer ${levelNumber}`, is_correct: true },
        { choice_text: `Incorrect answer ${levelNumber}`, is_correct: false },
      ],
    });
  expect(questionResponse.status).toBe(201);

  const sessionResponse = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', hostAuthorization)
    .send({ level_id: levelResponse.body.id, max_players: 5 });
  expect(sessionResponse.status).toBe(201);

  return {
    code: sessionResponse.body.code,
    question: questionResponse.body,
  };
}

async function startSession(code) {
  const res = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', hostAuthorization)
    .send({ status: 'RUNNING' });

  expect(res.status).toBe(200);
  expect(res.body.status).toBe('RUNNING');
}

test('host starts a session, player answers, and gameplay endpoints return expected data', async () => {
  const { code, question } = await createPlayableSession();

  const joined = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerAuthorization)
    .send({ nickname: `Player${randomInt(100000, 1000000)}` });
  expect(joined.status).toBe(201);

  await startSession(code);

  const currentQuestion = await request(app)
    .get(`/api/v1/sessions/${code}/question`)
    .set('Authorization', playerAuthorization);
  expect(currentQuestion.status).toBe(200);
  expect(currentQuestion.body).not.toHaveProperty('is_correct');
  currentQuestion.body.choices.forEach((choice) => {
    expect(choice).not.toHaveProperty('is_correct');
  });

  const correctChoice = question.choices.find((choice) => choice.is_correct);
  const answerData = { question_id: question.id, choice_id: correctChoice.id };
  const answer = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerAuthorization)
    .send(answerData);
  expect(answer.status).toBe(201);

  const duplicateAnswer = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerAuthorization)
    .send(answerData);
  expect(duplicateAnswer.status).toBe(409);
  expect(duplicateAnswer.body.error.code).toBe('ALREADY_ANSWERED');

  const leaderboard = await request(app)
    .get(`/api/v1/sessions/${code}/leaderboard`)
    .set('Authorization', playerAuthorization);
  expect(leaderboard.status).toBe(200);
  expect(leaderboard.body.data).toEqual(expect.any(Array));
});

test('an unseated player cannot answer a question in a running session', async () => {
  const { code, question } = await createPlayableSession();
  await startSession(code);

  const correctChoice = question.choices.find((choice) => choice.is_correct);
  const answer = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', unseatedPlayerAuthorization)
    .send({ question_id: question.id, choice_id: correctChoice.id });

  expect(answer.status).toBe(403);
  expect(answer.body.error.code).toBe('FORBIDDEN');
});
