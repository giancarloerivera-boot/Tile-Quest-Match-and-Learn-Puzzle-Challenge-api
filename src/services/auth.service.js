const userRepository = require('../repositories/user.repository');
const password = require('../security/password');
const token = require('../security/token');
const { unauthorized, notFound, conflict } = require('../errors/app-error');

// Rule: anyone who registers is a PLAYER. The role never comes from the client.
// A taken school_id or email is caught by the UNIQUE constraints (see constraint-map.js).
async function register(data) {
  const passwordHash = await password.hash(data.password);
  return userRepository.create({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    password_hash: passwordHash,
    role: 'PLAYER',
  });
}

// Rule: a wrong password and an unknown school ID give the SAME error.
// matches() compares against a dummy hash when there is no account, so both
// failures also take the same time. A stranger cannot find out who has an account.
async function login(schoolId, plainPassword) {
  const user = await userRepository.findForLogin(schoolId);
  const ok = await password.matches(plainPassword, user ? user.password_hash : null);
  if (!user || !ok) {
    throw unauthorized('The school ID or the password is wrong.', 'INVALID_CREDENTIALS');
  }
  return { token: token.issue(user), user };
}

function listUsers() {
  return userRepository.findAll();
}

// Rule: only an admin gets here (the route guard), and an admin cannot change their own
// role, so the last admin can never remove themselves.
async function changeRole(id, role, actor) {
  const user = await userRepository.findById(id);
  if (!user) throw notFound('USER_NOT_FOUND', `No account has the id ${id}.`);
  if (user.user_id === actor.user_id) {
    throw conflict('CANNOT_CHANGE_OWN_ROLE', 'An admin cannot change their own role.');
  }
  return userRepository.update(user, { role });
}

module.exports = { register, login, listUsers, changeRole };