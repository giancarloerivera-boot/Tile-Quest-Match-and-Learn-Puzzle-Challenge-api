# Tile-Quest-Match-and-Learn-Puzzle-Challenge API

[![CS 313 check](https://github.com/giancarloerivera-boot/Tile-Quest-Match-and-Learn-Puzzle-Challenge-api/actions/workflows/check.yml/badge.svg)](https://github.com/giancarloerivera-boot/Tile-Quest-Match-and-Learn-Puzzle-Challenge-api/actions/workflows/check.yml)

Backend API for **Tile-Quest-Match-and-Learn-Puzzle-Challenge**, a tournament game for the SorSU Bulan Campus library.  
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Gian Carlo D. Erivera (giancarloerivera-boot), BSCS 3-1
- Group and game concept: Group 4

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |
| Validation | express-validator |
| Passwords | bcrypt hashes (bcryptjs) |
| Login tokens | JSON Web Tokens (jsonwebtoken) |
| Uploads | multer |
| Logging | morgan |

## Setup

```bash
git clone https://github.com/giancarloerivera-boot/Tile-Quest-Match-and-Learn-Puzzle-Challenge-api.git
cd Tile-Quest-Match-and-Learn-Puzzle-Challenge-api
npm install
```

Copy `.env.example` to `.env`, then change these keys:

- `DB_PASSWORD`: your own PostgreSQL password.
- `JWT_SECRET`: a long random secret. Make one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then build the database and start the API:

```bash
npm run db:create    # first time only
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

The API listens on `http://localhost:3001/api/v1`. Open `/health` to check that it is up.

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (64 random characters) | Secret that signs login tokens. Never commit this. |
| JWT_EXPIRES_IN | 1h | How long a login token stays valid |
| CORS_ORIGINS | http://localhost:5173 | Web pages that may read the API from a browser, separated by commas |

## Who is calling

Users must register or log in before accessing protected account and game endpoints.

A user registers through `POST /auth/register` and logs in through `POST /auth/login`. After a successful login, the API returns a JSON Web Token (JWT). The user must include this token in the `Authorization` header when accessing protected endpoints.

The authorization header format is:

`Authorization: Bearer <token>`

The API verifies the token and identifies the user and their role (`HOST`, `PLAYER` or `ADMIN`). A client cannot choose its own role during registration, because new accounts are always assigned the `PLAYER` role.

The Library Game Hub uses the `X-Hub-Key` header instead.

| Header | Value | Used by |
|---|---|---|
| Authorization | Bearer token returned by login | Logged-in users |
| X-Hub-Key | The value of `HUB_API_KEY` | The Library Game Hub |

A token is valid for the time set in `JWT_EXPIRES_IN`. After that, log in again to get a new one.

## Endpoints

Base URL: `http://localhost:3001/api/v1`

### Hub endpoints

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | anyone | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | anyone | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | the Hub | 200 (401 without the key, 400 for a wrong `?since=`) |

### Accounts

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| POST | /auth/register | Register a new account (always a PLAYER) | anyone | 201 |
| POST | /auth/login | Log in and receive a JWT | anyone | 200 |
| GET | /auth/me | Get the currently authenticated account | any logged-in account | 200 |
| GET | /users | List all accounts, without password hashes | ADMIN | 200 |
| PATCH | /users/:id/role | Change an account's role | ADMIN | 200 |

### Levels

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| GET | /levels | List levels with paging, sorting and search. A host sees their own, an admin sees all | HOST, ADMIN | 200 |
| POST | /levels | Create a level. The caller becomes its owner | HOST, ADMIN | 201 |
| GET | /levels/:id | Read one level. Add `?include=questions` to get its questions and choices in the same answer | its owner, or ADMIN | 200 |
| PATCH | /levels/:id | Change one or more fields of a level | its owner, or ADMIN | 200 |
| PUT | /levels/:id/cover | Upload a cover picture (form-data, field `cover`) | its owner, or ADMIN | 200 (400 wrong type, 413 too big) |
| DELETE | /levels/:id | Delete a level that no game uses | its owner, or ADMIN | 204 (409 if a game uses it) |

### Questions and choices

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| GET | /levels/:id/questions | List the questions of a level, with paging | its owner, or ADMIN | 200 |
| POST | /levels/:id/questions | Add a question with its choices. Exactly one choice must be correct | its owner, or ADMIN | 201 |
| PATCH | /levels/:id/questions/:questionId | Change a question and its choices | its owner, or ADMIN | 200 |
| DELETE | /levels/:id/questions/:questionId | Delete a question | its owner, or ADMIN | 204 |

A question and its choices are saved together in one transaction: all of it or none of it.

### Games and players

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| POST | /sessions | Start a game. The server makes the six-digit join code | HOST, ADMIN | 201 |
| GET | /sessions/:code | Read a game by its join code | any logged-in account | 200 |
| PATCH | /sessions/:code | Start (`status: RUNNING`), close (`status: CLOSED`), or move to the next question (`current_position`). Send one of them, not both | the host of that game, or ADMIN | 200 (409 for a wrong move) |
| POST | /sessions/:code/players | Join a game. Joining again returns the same seat | any logged-in account | 201 the first time, 200 when rejoining |

### Playing a game

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| GET | /sessions/:code/question | The current question and its choices, never `is_correct` | any logged-in account | 200 (409 if the game is not running) |
| POST | /sessions/:code/answers | Answer the current question with `question_id` and `choice_id` | a player seated in the game | 201 |
| GET | /sessions/:code/leaderboard | Players ranked by score. Optional `?limit=` (1 to 100, default 10) | any logged-in account | 200 |

## Lists: paging, sorting and search

Every list answers with the same shape:

```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 10, "total": 25, "pages": 3 } }
```

An empty list is still 200.

| Query | Meaning | Rule |
|---|---|---|
| `page` | Which page | a whole number from 1 |
| `limit` | Rows per page | 1 to 50 |
| `sort` | Column to sort by | only a column on the allow-list of that list (for levels: level_id, level_number, difficulty, tile_count, time_limit). Anything else is 400 |
| `order` | `asc` or `desc` | anything else is 400 |
| `q` | Search word | at most 50 characters. It is bound as a parameter, never written into the SQL |

## Cover upload

`PUT /levels/:id/cover` takes one picture in the form-data field `cover`.

- Only PNG or JPEG (400 `INVALID_FILE_TYPE` otherwise).
- At most 1 MB (413 `FILE_TOO_LARGE`).
- The server chooses the file name. The name the client sends is never used.
- Pictures are served from `/uploads`.

## Errors

Every error uses one shape, with a code and a message. A response never shows a stack trace or SQL.

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "..." } }
```

| Status | When | Example codes |
|---|---|---|
| 400 | A body field or a URL value breaks a rule. The message names the field | VALIDATION_FAILED, INVALID_FILE_TYPE, CHOICE_NOT_IN_QUESTION |
| 401 | Missing, invalid or expired token; a wrong password or unknown school ID; the Hub key is missing or wrong | AUTH_REQUIRED, INVALID_TOKEN, INVALID_CREDENTIALS, HUB_KEY_REQUIRED |
| 403 | The caller's role is not allowed, the row belongs to another host, or the player has no seat in the game | FORBIDDEN |
| 404 | The level, question, game or account does not exist | LEVEL_NOT_FOUND, QUESTION_NOT_FOUND, SESSION_NOT_FOUND, USER_NOT_FOUND |
| 409 | The request conflicts with the current state | SCHOOL_ID_TAKEN, EMAIL_TAKEN, CANNOT_CHANGE_OWN_ROLE, SESSION_ENDED, SESSION_FULL, NICKNAME_TAKEN, LEVEL_IN_USE, LEVEL_FROZEN, INVALID_STATUS_CHANGE, GAME_NOT_RUNNING, NOT_NEXT_QUESTION, NO_MORE_QUESTIONS, NOT_CURRENT_QUESTION, ALREADY_ANSWERED |
| 413 | The uploaded file is over 1 MB | FILE_TOO_LARGE |

## Rules of my game

- A host owns the levels they create. Another host cannot read, change or delete them (403).
- A question has exactly one correct choice (400 otherwise). The server sets the position of each question.
- A level that a game already uses is frozen: its questions cannot change (409 `LEVEL_FROZEN`), and the level cannot be deleted (409 `LEVEL_IN_USE`).
- A player can join a game and cannot start one (403).
- A game has three states: OPEN, RUNNING and CLOSED. It can go OPEN to RUNNING, RUNNING to CLOSED, or OPEN to CLOSED. Any other change answers 409 `INVALID_STATUS_CHANGE`. A closed game cannot be changed again and does not accept new players (409).
- Starting a game (RUNNING) needs a level with at least one question. It sets the current question to 1 and starts its timer.
- The host moves to the next question with `current_position`. Only the next question is allowed (409 `NOT_NEXT_QUESTION`), and after the last one the answer is 409 `NO_MORE_QUESTIONS`.
- A player answers only the current question, only while the game is RUNNING, and only if they have a seat (403 otherwise). A second answer to the same question answers 409 `ALREADY_ANSWERED`.
- The server measures the time. The client sends only `question_id` and `choice_id`, so it cannot edit its time or score.
- Scoring: `points = round(1000 × (1 − elapsed / (2 × limit)))` for a correct answer, where `limit` is the level's `time_limit` in seconds (20 if the level has none). A wrong answer, or one at or after the limit, scores 0. Example:

## How to run the tests
npm.cmd test
npm.cmd run test:coverage
Tests use a separate database named <DB_NAME>_test, so your own data is never touched.

## Live API

Base URL: <https://tilequest-api-erivera-sg.onrender.com/api/v1>

- Health: <https://tilequest-api-erivera-sg.onrender.com/api/v1/health>
- Swagger UI: <https://tilequest-api-erivera-sg.onrender.com/api/v1/docs/>
- OpenAPI 3: <https://tilequest-api-erivera-sg.onrender.com/api/v1/openapi.json>

## API documentation

When the local server is running, use [Swagger UI](http://localhost:3001/api/v1/docs/)
or view the [OpenAPI 3 document](http://localhost:3001/api/v1/openapi.json).
In Swagger UI, log in through `POST /auth/login`, select **Authorize**, and
enter the returned bearer token to try protected endpoints.

## Deploying to Render

[`render.yaml`](./render.yaml) defines the existing Oregon web service, its
Singapore replacement, and the PostgreSQL database. The API must be in the
database's region to use Render's private network. The Oregon service is kept
temporarily; switch clients to the Singapore URL above before removing it.
Provide values for `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and
`ADMIN_PASSWORD` for the Singapore service. `ADMIN_PASSWORD` must be at least
12 characters. Verify `<service-url>/api/v1/health` after deployment.

The free web service may sleep after inactivity, so its first request after a
sleep can take longer while it starts. The free PostgreSQL database has a
limited lifetime; check the current Render plan details before relying on it
for persistent data.