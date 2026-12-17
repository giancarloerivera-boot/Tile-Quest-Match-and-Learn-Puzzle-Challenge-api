# API reference: Tile Quest Match and Learn Puzzle Challenge API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check API and database health | nothing | 200, 503 |
| GET | `/game-info` | Get the game card for the Library Game Hub | nothing | 200 |
| GET | `/results` | List finished games and their players and podiums | X-Hub-Key | 200, 400, 401 |

## Documentation

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/openapi.json` | Get this OpenAPI document as JSON | nothing | 200 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register a player account | nothing | 201, 400, 409 |
| POST | `/auth/login` | Log in with a school ID and password | nothing | 200, 400, 401 |
| GET | `/auth/me` | Get the authenticated account | login | 200, 401 |
| GET | `/users` | List accounts | login | 200, 401, 403 |
| PATCH | `/users/{id}/role` | Change an account role | login | 200, 400, 401, 403, 404, 409 |

## Levels

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/levels` | List levels with pagination and optional search | login | 200, 400, 401, 403 |
| POST | `/levels` | Create a level | login | 201, 400, 401, 403, 409 |
| GET | `/levels/{id}` | Get one level | login | 200, 400, 401, 403, 404 |
| PATCH | `/levels/{id}` | Update a level | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/levels/{id}` | Delete a level | login | 204, 401, 403, 404, 409 |
| PUT | `/levels/{id}/cover` | Upload or replace a level cover picture | login | 200, 400, 401, 403, 404, 413 |

## Questions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/levels/{id}/questions` | List questions in a level | login | 200, 400, 401, 403, 404 |
| POST | `/levels/{id}/questions` | Add a question to a level | login | 201, 400, 401, 403, 404, 409 |
| PATCH | `/levels/{id}/questions/{questionId}` | Update a question and optionally replace its choices | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/levels/{id}/questions/{questionId}` | Delete a question | login | 204, 401, 403, 404, 409 |

## Games

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a game session | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Get a game session by its join code | login | 200, 401, 404 |
| PATCH | `/sessions/{code}` | Change game status or move to the next question | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/players` | Join a session or return an existing seat | login | 200, 201, 400, 401, 404, 409 |
| GET | `/sessions/{code}/question` | Get the current question and its choices | login | 200, 401, 404, 409 |
| POST | `/sessions/{code}/answers` | Submit an answer to the current question | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | Get the game leaderboard | login | 200, 400, 401, 404 |

