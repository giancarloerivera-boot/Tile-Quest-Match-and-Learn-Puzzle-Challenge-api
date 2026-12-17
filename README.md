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
- Scoring: `points = round(1000 × (1 − elapsed / (2 × limit)))` for a correct answer, where `limit` is the level's `time_limit` in seconds (20 if the level has none). A wrong answer, or one at or after the limit, scores 0. Example: limit 20 s, correct after 10 s gives 750 points.
- Points are added inside one transaction with the answer, so two answers at the same moment never lose points.
- The leaderboard ranks players by score. Tied players share a rank and the next rank is skipped (1, 2, 2, 4).
- A game has a limit of players (`max_players`, 2 to 100, default 30). A full game answers 409.
- A nickname is unique inside one game. A second player with the same nickname gets 409.
- One account has one seat per game. Joining again returns the same seat with 200, with the same score.
- New registrations always receive the PLAYER role. Only an ADMIN can change account roles.
- An ADMIN cannot change their own role.
- A wrong password and an unknown school ID give the same 401, so nobody can find out which accounts exist.

## What "completed" means in my game

A player completed the game when they answered every question of the level, even if some answers were wrong or late. The server sets `completed` when the player's last answer is saved, and checks every seat again when the host closes the game. `GET /results` reports this value.

## How the code is organized

A request goes through these layers, and each one has one job:

| Folder | Job |
|---|---|
| `src/routes` | Maps a URL and a method to its guards, rules and controller |
| `src/validators` | Checks every field of a request and names the field that fails |
| `src/middlewares` | Identifies the caller from the token, checks roles, handles uploads and errors |
| `src/controllers` | Reads the request and sends the response. Holds no game rules |
| `src/services` | The rules: who may do what, and what conflicts |
| `src/repositories` | The only place that talks to the database |
| `src/models` | Sequelize models, one per table |
| `src/security` | Password hashing and token signing |
| `src/errors` | The error helpers and the map from database rules to answers |

## Security

- Passwords are stored only as bcrypt hashes. A password must be 8 to 72 characters and contain a letter and a number. The hash is never returned by any endpoint.
- Login tokens are signed with `JWT_SECRET`. A token that was changed is rejected with 401.
- A request body never decides a role or an owner. The server sets them.
- The player-facing question never includes `is_correct`.
- `?sort=` accepts only a fixed list of columns, and `?q=` is bound as a parameter.
- Uploaded files are limited by type and size and are renamed by the server.
- `.env` is never committed. `.env.example` lists every key with a placeholder.

## Tables

| Table | What it stores |
|---|---|
| `admin` | Administrator accounts (username, password hash, role) |
| `player` | Player accounts with total score, current level and lives |
| `level` | Game levels with difficulty, tile count, time limit, cover picture and the host who owns it |
| `puzzle` | One puzzle per level with the number of required pairs |
| `question` | Quiz questions for each level, with a position |
| `choice` | The choices of a question. The database allows only one correct choice per question |
| `game_progress` | Each player's score and completion per level |
| `users` | School accounts with school ID, email, role and a bcrypt password hash |
| `game_session` | A game with its six-digit join code, host, level, player limit, status, current question and its start time |
| `seat` | A player's seat in a game session with nickname, score and completed |
| `answer` | One answer per seat per question, with the choice, whether it was correct, the time taken and the points |

## Testing with Postman

The collection is in the `postman` folder: **Tile-Quest-API.postman_collection.json**, with 75 requests.

1. Start the API with `npm run dev`.
2. In Postman, click **Import** and choose the collection file from the `postman` folder.
3. Open the collection and check that `baseUrl` is set to `http://localhost:3001/api/v1`.
4. Open **Run collection** and click **Run**. The **Log in** folder runs first and saves a token for each role.

The collection has six folders: Log in, Accounts, Levels (Module 1), Sessions and players (Module 2), Question bank, and Play a whole game. The tests check the expected status codes, error codes, account roles and response fields. "Play a whole game" creates a level with two questions, plays it with two players, and checks the leaderboard and `/results`.

For a clean run, rebuild the database first with `npm run db:reset`. You can also run the collection from the command line:

```bash
npx newman run postman/Tile-Quest-API.postman_collection.json
```

For the cover upload requests, use the files in `postman/fixtures/` (form-data, key `cover`, type File).

## How to run the tests

Tests use Jest and supertest.

```bash
npm test                # run every test
npm run test:coverage   # run every test and show which lines ran
```

Tests use a separate database named `<DB_NAME>_test`, which is rebuilt from the migrations and the seed data on every run, so your own data is never touched. On Windows PowerShell, use `npm.cmd` instead of `npm` if scripts are blocked.

## Live API

Live API: https://tilequest-api-erivera-sg.onrender.com/api/v1

- Health: <https://tilequest-api-erivera-sg.onrender.com/api/v1/health>
- Swagger UI: <https://tilequest-api-erivera-sg.onrender.com/api/v1/docs/>
- OpenAPI 3: <https://tilequest-api-erivera-sg.onrender.com/api/v1/openapi.json>

The free web service sleeps after 15 minutes without requests, so the first request can take about a minute. The live database has no seed data: the first ADMIN account is made from the `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` settings.

## API documentation

When the local server is running, use [Swagger UI](http://localhost:3001/api/v1/docs/)
or view the [OpenAPI 3 document](http://localhost:3001/api/v1/openapi.json).
In Swagger UI, log in through `POST /auth/login`, select **Authorize**, and
enter the returned bearer token to try protected endpoints.

## Deploying to Render

[`render.yaml`](./render.yaml) defines the web service and its PostgreSQL database. Both must be in the same region (Singapore) so the API can use Render's private network.

1. On render.com, sign in with GitHub, choose **New**, then **Blueprint**, and select this repository.
2. Type the four values that are not stored in the file: `HUB_API_KEY` (a long random key), `CORS_ORIGINS`, `ADMIN_SCHOOL_ID` (for example `2026-0001`) and `ADMIN_PASSWORD` (at least 12 characters). Then click **Apply**.
3. Watch the logs. The service runs the migrations, creates the first admin, and starts.
4. Open `<service-url>/api/v1/health`. It should answer `"database": "up"`.

The free PostgreSQL database expires 30 days after it is created, so check the date in the Render dashboard.

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Demo accounts

The seeders create these accounts for testing. They all share one demo password, `User1234`. It exists only for local testing and is stored as a bcrypt hash.

| school_id | Role |
|---|---|
| 2099-0001 | HOST |
| 2099-0002 | PLAYER |
| 2099-0003 | HOST |
| 2099-0004 | PLAYER |
| 2099-0005 | ADMIN |