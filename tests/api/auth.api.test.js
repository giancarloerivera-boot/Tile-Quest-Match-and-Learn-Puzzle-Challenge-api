const { randomInt } = require('crypto');
const { app, request } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

const usedSchoolIds = new Set();
const password = 'CorrectHorse123';

function newSchoolId() {
  let schoolId;
  do {
    schoolId = `${randomInt(1000, 10000)}-${randomInt(1000, 10000)}`;
  } while (usedSchoolIds.has(schoolId));
  usedSchoolIds.add(schoolId);
  return schoolId;
}

function registrationData(schoolId = newSchoolId(), overrides = {}) {
  return {
    school_id: schoolId,
    full_name: 'Auth API Test User',
    email: `auth-${schoolId.replace('-', '')}@tilequest.test`,
    password,
    ...overrides,
  };
}

test('registers a new account without exposing its password hash', async () => {
  const data = registrationData();
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send(data);

  expect(res.status).toBe(201);
  expect(res.body.user.school_id).toBe(data.school_id);
  expect(res.body.user).not.toHaveProperty('password_hash');
  expect(res.body).not.toHaveProperty('password_hash');
});

test('ignores a requested ADMIN role and registers the account as PLAYER', async () => {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send(registrationData(newSchoolId(), { role: 'ADMIN' }));

  expect(res.status).toBe(201);
  expect(res.body.user.role).toBe('PLAYER');
});

test('returns SCHOOL_ID_TAKEN when registering the same school ID again', async () => {
  const data = registrationData();
  const first = await request(app).post('/api/v1/auth/register').send(data);
  expect(first.status).toBe(201);

  const duplicate = await request(app).post('/api/v1/auth/register').send(data);

  expect(duplicate.status).toBe(409);
  expect(duplicate.body.error.code).toBe('SCHOOL_ID_TAKEN');
});

test('rejects a weak password with a validation error', async () => {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send(registrationData(newSchoolId(), { password: 'short1' }));

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});

test('logs in with the registered password and returns a token', async () => {
  const data = registrationData();
  const registered = await request(app).post('/api/v1/auth/register').send(data);
  expect(registered.status).toBe(201);

  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ school_id: data.school_id, password });

  expect(res.status).toBe(200);
  expect(res.body.token).toEqual(expect.any(String));
});

test('wrong password and unknown school ID return the same credentials error', async () => {
  const data = registrationData();
  const registered = await request(app).post('/api/v1/auth/register').send(data);
  expect(registered.status).toBe(201);

  const wrongPassword = await request(app)
    .post('/api/v1/auth/login')
    .send({ school_id: data.school_id, password: 'WrongPassword123' });
  const unknownSchoolId = await request(app)
    .post('/api/v1/auth/login')
    .send({ school_id: newSchoolId(), password });

  expect(wrongPassword.status).toBe(401);
  expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
  expect(unknownSchoolId.status).toBe(401);
  expect(unknownSchoolId.body.error.code).toBe(wrongPassword.body.error.code);
});

test('requires a token for /me and returns the account when authenticated', async () => {
  const data = registrationData();
  const registered = await request(app).post('/api/v1/auth/register').send(data);
  expect(registered.status).toBe(201);

  const unauthenticated = await request(app).get('/api/v1/auth/me');
  expect(unauthenticated.status).toBe(401);
  expect(unauthenticated.body.error.code).toBe('AUTH_REQUIRED');

  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ school_id: data.school_id, password });
  expect(login.status).toBe(200);

  const authenticated = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${login.body.token}`);

  expect(authenticated.status).toBe(200);
  expect(authenticated.body.user.school_id).toBe(data.school_id);
});
