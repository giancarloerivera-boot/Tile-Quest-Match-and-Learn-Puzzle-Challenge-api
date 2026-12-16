// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

const REQUIRED = [
  'HUB_API_KEY', 'JWT_SECRET', 'CORS_ORIGINS',
];
if (!process.env.DATABASE_URL) {
  REQUIRED.push('DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD');
}
const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3001,
  databaseUrl: process.env.DATABASE_URL,
  dbSsl: process.env.DB_SSL === 'true',
  hubApiKey: process.env.HUB_API_KEY,
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    name: process.env.NODE_ENV === 'test' ? `${process.env.DB_NAME}_test` : process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
  // Passwords: the bcrypt cost factor. 10 means 2^10 rounds of hashing.
  bcryptRounds: 10,
  // Login tokens: signed with the secret, valid for JWT_EXPIRES_IN.
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  // Pages allowed to read the API from a browser: a comma-separated list.
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};