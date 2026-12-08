const { matchedData } = require('express-validator');
const authService = require('../services/auth.service');
const env = require('../config/env');

// What a client may see of an account. The password hash is never in this list.
function toJson(user) {
  return {
    id: user.user_id,
    school_id: user.school_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
  };
}

async function register(req, res) {
  const data = matchedData(req, { locations: ['body'] });   // only fields that passed a rule
  const user = await authService.register(data);
  res.status(201).json({ user: toJson(user) });
}

async function login(req, res) {
  const { school_id: schoolId, password } = matchedData(req, { locations: ['body'] });
  const { token, user } = await authService.login(schoolId, password);
  res.status(200).json({
    token,
    token_type: 'Bearer',
    expires_in: env.jwt.expiresIn,
    user: toJson(user),
  });
}

// req.account was read fresh from the database by currentUser.
function me(req, res) {
  res.status(200).json({ user: toJson(req.account) });
}

async function listUsers(req, res) {
  const users = await authService.listUsers();
  res.status(200).json({ users: users.map(toJson) });
}

async function changeRole(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { role } = matchedData(req, { locations: ['body'] });
  const user = await authService.changeRole(id, role, req.user);
  res.status(200).json({ user: toJson(user) });
}

module.exports = { register, login, me, listUsers, changeRole };