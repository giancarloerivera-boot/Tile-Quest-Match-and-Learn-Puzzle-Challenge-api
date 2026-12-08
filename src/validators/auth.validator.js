const { body, param } = require('express-validator');

// bcrypt only reads the first 72 BYTES of a password, so we count bytes, not characters.
const withinBcryptLimit = (value) => Buffer.byteLength(value, 'utf8') <= 72;

const registerRules = [
  body('school_id')                      // users.school_id VARCHAR(50), unique
    .exists().withMessage('school_id is required')
    .bail()
    .isString().withMessage('school_id must be text')
    .bail()
    .trim()
    .matches(/^[0-9]{4}-[0-9]{4}$/).withMessage('school_id must look like 2026-0001'),
  body('full_name')                      // users.full_name VARCHAR(100)
    .exists().withMessage('full_name is required')
    .bail()
    .isString().withMessage('full_name must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('full_name must be 2 to 100 characters long'),
  body('email')                          // users.email VARCHAR(255), unique
    .exists().withMessage('email is required')
    .bail()
    .isString().withMessage('email must be text')
    .bail()
    .trim()
    .isEmail().withMessage('email must be a valid email address')
    .bail()
    .isLength({ max: 255 }).withMessage('email must be at most 255 characters long')
    .toLowerCase(),
  body('password')
    .exists().withMessage('password is required')
    .bail()
    .isString().withMessage('password must be text')
    .bail()
    .isLength({ min: 8 }).withMessage('password must be at least 8 characters long')
    .bail()
    .custom(withinBcryptLimit).withMessage('password must be at most 72 bytes long')
    .bail()
    .matches(/[A-Za-z]/).withMessage('password must contain a letter')
    .matches(/[0-9]/).withMessage('password must contain a number'),
  // There is no rule for "role" on purpose. matchedData() only returns fields that
  // have a rule, so a "role" sent in the body never reaches the service.
];

// Login checks only that both fields exist and are text. A strength rule here would
// tell a stranger what a valid password looks like.
const loginRules = [
  body('school_id')
    .exists().withMessage('school_id is required')
    .bail()
    .isString().withMessage('school_id must be text'),
  body('password')
    .exists().withMessage('password is required')
    .bail()
    .isString().withMessage('password must be text'),
];

const roleRules = [
  param('id')
    .isInt({ min: 1 }).withMessage('id must be a positive whole number')
    .toInt(),
  body('role')
    .exists().withMessage('role is required')
    .bail()
    .isIn(['PLAYER', 'HOST', 'ADMIN']).withMessage('role must be PLAYER, HOST or ADMIN'),
];

module.exports = { registerRules, loginRules, roleRules };