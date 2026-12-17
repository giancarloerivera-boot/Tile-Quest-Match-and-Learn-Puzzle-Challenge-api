# Technical specification: Tile Quest Match and Learn Puzzle Challenge API

Version 1.0.0 · SE1 backend · Gian Carlo D. Erivera (giancarloerivera-boot) · BSCS 3-1 · Group 4

## 1. Purpose and scope

Tile Quest is an educational multiplayer game for SorSU Bulan Campus library players. Players join a host's six-digit game, answer timed questions, and compare scores on a leaderboard. Hosts create levels and question banks; the Library Game Hub reads finished-game results.

This SE1 build provides the Node.js/Express API, PostgreSQL persistence, authentication, gameplay rules, and the OpenAPI contract. The SE2 client is expected to provide the player, host, and administration screens. It does not replace server-side authorization or scoring.

## 2. Architecture

![Request architecture](diagrams/architecture.svg)

A request enters `src/app.js` for security headers, CORS, JSON parsing, static uploads, and `/api/v1` routing. The routes apply authentication, role guards, and validators before controllers call services. Services implement game rules through repositories and Sequelize models. Errors pass through the shared error handler into the `{ "error": { "code": "...", "message": "..." } }` response shape.

| Layer | Folder | Responsibility | Must not do |
|---|---|---|---|
| Routes and middleware | `src/routes`, `src/middlewares` | Match method/path and apply identity, role, upload, and validation guards | Implement scoring or database queries |
| Validators | `src/validators` | Validate request fields and normalize input | Trust client-supplied ownership or role |
| Controllers | `src/controllers` | Translate HTTP input into service calls and responses | Contain domain rules or direct SQL |
| Services | `src/services` | Enforce ownership, game state transitions, scoring, and transactions | Build HTTP responses |
| Repositories | `src/repositories` | Query and persist through Sequelize | Decide HTTP status codes |
| Models and migrations | `src/models`, `db/migrations` | Represent the schema, associations, and database constraints | Return secret fields to clients |

## 3. Data

The database has 11 tables. Seven are used by the current API (`users`, `level`, `question`, `choice`, `game_session`, `seat`, and `answer`). Four (`admin`, `player`, `puzzle`, and `game_progress`) remain from the earlier game-design schema and are not used by current API models. See the [data dictionary](data-dictionary.md) for every column and database rule.

![Entity relationship diagram](diagrams/erd.svg)

The database enforces primary and foreign keys, unique school IDs and emails, unique game codes, one seat per account per game, unique nicknames per game, one question position per level, and one answer per seat/question. Question-choice replacement and answer-plus-score writes use transactions. Application-level rules such as one correct choice per question and valid game-state transitions are enforced by services and validators rather than database CHECK constraints. Database uniqueness conflicts are translated by `src/errors/constraint-map.js`.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Passwords are bcrypt-hashed; hashes are excluded from default user queries and API responses. |
| Login and tokens | Login returns a signed JWT. Protected routes use `Authorization: Bearer <token>`; missing, invalid, or expired tokens are rejected. |
| Roles | Registration always creates a `PLAYER`. Only an `ADMIN` can change roles, and an admin cannot change their own role. |
| Input | Express validators check request data; list sorting is allow-listed; search values are bound parameters. |
| Trust boundary | The server owns role, level ownership, question timing, answer correctness, score, and game state. The client submits only the question and selected choice. |
| Browsers (CORS) | Browser origins must be listed in `CORS_ORIGINS`; wildcard origins are not used. Helmet sets security headers. |
| Library Game Hub | `GET /results` uses a separate `X-Hub-Key` (`HUB_API_KEY`) rather than a player JWT. |
| Uploads | Level covers accept PNG/JPEG up to 1 MB, are renamed by the server, and are served from `/uploads`. |

## 5. Quality

The repository has 37 passing Jest tests in 9 suites under `tests/unit/` and `tests/api/`. The measured line coverage is 77.22% across `src/**/*.js` (excluding `src/server.js`), above the Week 16 check's 60% minimum. Reproduce the result with `npm run test:coverage`. The Postman collection is `postman/Tile-Quest-API.postman_collection.json` and contains 75 requests. `npm run check` runs the project checks, including the collection, automated tests, live API checks, and portfolio documents.

## 6. Deployment

[`render.yaml`](../render.yaml) defines a Node web service and PostgreSQL database in Singapore. The service uses `npm run start:render`, which runs migrations, creates the configured initial admin, and starts the server. Secrets and the allowed frontend origins are supplied as Render environment variables; they are not stored in the repository.

The README lists the configured live API at `https://tilequest-api-erivera-sg.onrender.com/api/v1`. Render's free web service may sleep between requests, so its first response can be delayed. The free PostgreSQL database has a limited lifetime; check its current expiry in the Render dashboard. Cover uploads use the service filesystem and should be treated as non-durable across service replacements.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Keep timing and scoring on the server | A client must not be able to change elapsed time, correctness, or points. | Accepting a client-computed score. |
| Freeze a level after a game uses it | Existing games need a stable question set for repeatable results. | Allowing edits that could change an in-progress or completed game. |
| Use a unique seat per user and session | Rejoining returns the existing player and score instead of creating duplicates. | Creating a new seat for every join request. |
| Store a question's choices separately and replace them transactionally | Questions and choices stay consistent if an update fails. | Updating the question and choices in separate writes. |
| Keep the Library Hub key separate from user login | The Hub is a trusted integration, not an interactive game account. | Giving the Hub an administrator account or a player token. |
