// Database settings for BOTH the running API and sequelize-cli.
// Values come from .env - nothing secret is written in this file.
const env = require('./env');

const settings = {
  dialect: 'postgres',
  logging: false,
  // Track seeders in a table, the same way migrations are tracked,
  // so running "db:seed:all" twice does not insert the data twice.
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
};

if (env.databaseUrl) {
  settings.url = env.databaseUrl;
  if (env.dbSsl) {
    settings.dialectOptions = {
      ssl: { require: true, rejectUnauthorized: false },
    };
  }
} else {
  settings.username = env.db.user;
  settings.password = env.db.password;
  settings.database = env.db.name;
  settings.host = env.db.host;
  settings.port = env.db.port;
}

module.exports = {
  development: settings,
  test: settings,
  production: settings,
};
