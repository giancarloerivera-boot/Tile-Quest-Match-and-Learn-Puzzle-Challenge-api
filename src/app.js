// Builds the Express app. Does NOT start listening - server.js does that.
const path = require('path');
const express = require('express');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

// Middleware runs in this order for every request.
if (env.nodeEnv !== 'test') app.use(morgan('dev'));   // 1. one log line per request
app.use(express.json());                              // 2. turn the JSON body into req.body

// Pictures that hosts upload are served as plain files.
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));   // 3. uploaded pictures

// Hub Contract: every endpoint lives under /api/v1
app.use('/api/v1', routes);                           // 4. the routes

app.use(notFound);                                    // 5. no route matched
app.use(errorHandler);                                // 6. something was thrown

module.exports = app;