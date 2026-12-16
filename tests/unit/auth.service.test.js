jest.mock('../../src/repositories/user.repository', () => ({
  findForLogin: jest.fn(),
}));
jest.mock('../../src/security/password', () => ({
  matches: jest.fn(),
}));

const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const authService = require('../../src/services/auth.service');

test('wrong password and unknown school ID throw the same credentials error', async () => {
  userRepository.findForLogin
    .mockResolvedValueOnce({ school_id: '2099-0001', password_hash: 'stored-hash' })
    .mockResolvedValueOnce(null);
  password.matches.mockResolvedValue(false);

  const wrongPassword = await authService.login('2099-0001', 'wrong-password').catch((error) => error);
  const unknownSchoolId = await authService.login('9999-9999', 'wrong-password').catch((error) => error);

  expect(wrongPassword).toMatchObject({
    code: 'INVALID_CREDENTIALS',
    message: 'The school ID or the password is wrong.',
  });
  expect(unknownSchoolId).toMatchObject({
    code: wrongPassword.code,
    message: wrongPassword.message,
  });
  expect(password.matches).toHaveBeenNthCalledWith(1, 'wrong-password', 'stored-hash');
  expect(password.matches).toHaveBeenNthCalledWith(2, 'wrong-password', null);
});
