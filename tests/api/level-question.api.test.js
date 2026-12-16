const { randomInt } = require('crypto');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let hostAuthorization;
let playerAuthorization;
const usedLevelNumbers = new Set();

beforeAll(async () => {
  hostAuthorization = await bearer('2099-0001');
  playerAuthorization = await bearer('2099-0002');
});

function newLevelData() {
  let levelNumber;
  do {
    levelNumber = randomInt(11, 1000);
  } while (usedLevelNumbers.has(levelNumber));
  usedLevelNumbers.add(levelNumber);

  return {
    level_number: levelNumber,
    difficulty: 'Easy',
    tile_count: 12,
    time_limit: 30,
  };
}

async function createLevel(authorization) {
  const data = newLevelData();
  const res = await request(app)
    .post('/api/v1/levels')
    .set('Authorization', authorization)
    .send(data);

  if (res.status !== 201) {
    throw new Error(`level creation answered ${res.status}: ${JSON.stringify(res.body)}`);
  }
  return { ...res.body, ...data };
}

function questionData(levelNumber, twoCorrectChoices = false) {
  return {
    question_text: `Question for level ${levelNumber}?`,
    choices: [
      { choice_text: `Correct choice ${levelNumber}`, is_correct: true },
      { choice_text: `Another choice ${levelNumber}`, is_correct: twoCorrectChoices },
      { choice_text: `Wrong choice ${levelNumber}`, is_correct: false },
    ],
  };
}

test('host creates a level with status 201', async () => {
  const data = newLevelData();
  const res = await request(app)
    .post('/api/v1/levels')
    .set('Authorization', hostAuthorization)
    .send(data);

  expect(res.status).toBe(201);
  expect(res.body.level_number).toBe(data.level_number);
});

test('level list returns the data and meta envelope', async () => {
  const level = await createLevel(hostAuthorization);
  const res = await request(app)
    .get('/api/v1/levels')
    .set('Authorization', hostAuthorization);

  expect(res.status).toBe(200);
  expect(res.body).toEqual(expect.objectContaining({
    data: expect.any(Array),
    meta: expect.any(Object),
  }));
  expect(res.body.data.some((item) => item.id === level.id)).toBe(true);
});

test('rejects an unsupported level sort with a validation error', async () => {
  await createLevel(hostAuthorization);
  const res = await request(app)
    .get('/api/v1/levels?sort=not_a_level_column')
    .set('Authorization', hostAuthorization);

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});

test('a player cannot create a level', async () => {
  const res = await request(app)
    .post('/api/v1/levels')
    .set('Authorization', playerAuthorization)
    .send(newLevelData());

  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
});

test('level routes require a token', async () => {
  const res = await request(app).get('/api/v1/levels');

  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('AUTH_REQUIRED');
});

test('an unknown level ID returns LEVEL_NOT_FOUND', async () => {
  const res = await request(app)
    .get('/api/v1/levels/999999999')
    .set('Authorization', hostAuthorization);

  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('LEVEL_NOT_FOUND');
});

test('a host can add a question with exactly one correct choice', async () => {
  const level = await createLevel(hostAuthorization);
  const res = await request(app)
    .post(`/api/v1/levels/${level.id}/questions`)
    .set('Authorization', hostAuthorization)
    .send(questionData(level.level_number));

  expect(res.status).toBe(201);
  expect(res.body.level_id).toBe(level.id);
  expect(res.body.choices.filter((choice) => choice.is_correct)).toHaveLength(1);
});

test('a host cannot add a question with two correct choices', async () => {
  const level = await createLevel(hostAuthorization);
  const res = await request(app)
    .post(`/api/v1/levels/${level.id}/questions`)
    .set('Authorization', hostAuthorization)
    .send(questionData(level.level_number, true));

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});
