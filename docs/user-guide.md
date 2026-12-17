# User guide: Tile Quest Match and Learn Puzzle Challenge API

This guide describes the API workflows for players, hosts, administrators, and the Library Game Hub. The local base URL is `http://localhost:3001/api/v1`; the configured live base URL is `https://tilequest-api-erivera-sg.onrender.com/api/v1`. The complete endpoint list is in the [API reference](api-reference.md), and the running service provides Swagger UI at `/docs/`.

## Players

1. Register with `POST /auth/register`, providing `school_id`, `full_name`, `email`, and `password`. Registration always assigns the `PLAYER` role.
2. Log in with `POST /auth/login`. Keep the returned token and send it as `Authorization: Bearer <token>` on protected requests. `GET /auth/me` returns the signed-in account.
3. Ask the host for the six-digit session code. Join with `POST /sessions/{code}/players` and a 2–30 character `nickname`. Joining the same game again returns the existing seat and score.
4. While the host has started the game, load `GET /sessions/{code}/question`. Choose one of its choices and submit `question_id` and `choice_id` to `POST /sessions/{code}/answers`. The API does not include the correct answer in the player-facing question.
5. View scores with `GET /sessions/{code}/leaderboard`. The default is the top 10; `limit` can be from 1 to 100. Ties share a rank and the next rank is skipped.

A player counts as having completed a game after submitting an answer for every question in its level. Wrong or late answers still count toward completion, but score zero. The server measures elapsed time and calculates points; a client cannot submit its own time or score.

## Hosts

1. Sign in with a `HOST` account. Create levels with `POST /levels`, then add questions and their choices using `POST /levels/{id}/questions`. Every question needs exactly one correct choice.
2. Create a session with `POST /sessions`, optionally supplying `level_id` and `max_players` (2–100; default 30). The response contains the six-digit code to share with players.
3. Start the session by sending `{"status":"RUNNING"}` to `PATCH /sessions/{code}`. After each question, move forward by sending the next `current_position`. Close with `{"status":"CLOSED"}`.

A host can manage only their own levels and sessions; an admin can manage all. A level already used by a game cannot be edited or deleted. A game can move from OPEN to RUNNING or CLOSED, and from RUNNING to CLOSED.

## Admins

An admin can list users with `GET /users` and change a user's role with `PATCH /users/{id}/role`. Registration does not create admins. On a new Render deployment, the configured `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` values are used to create the first admin. An admin cannot change their own role.

## The Library Game Hub

The Hub reads the finished-game feed from `GET /results` using the `X-Hub-Key` header set to the deployment's `HUB_API_KEY`. The optional `since` query value filters results to games finished at or after the supplied timestamp. The response includes completed games, their players, and the top three. A missing or incorrect key returns 401; an invalid `since` value returns 400.

## When something goes wrong

Errors use one response shape: `{"error":{"code":"...","message":"..."}}`. Common cases include:

| Status | Example | What to do |
|---|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_FILE_TYPE` | Correct the named field or use a PNG/JPEG cover within the 1 MB limit. |
| 401 | `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS`, `HUB_KEY_REQUIRED` | Log in again, or check the Hub key configuration. |
| 403 | `FORBIDDEN` | Use an account with the required role or ownership. |
| 404 | `LEVEL_NOT_FOUND`, `SESSION_NOT_FOUND` | Check the ID or six-digit session code. |
| 409 | `SESSION_FULL`, `ALREADY_ANSWERED`, `GAME_NOT_RUNNING`, `LEVEL_FROZEN` | Refresh the game state and follow the current host/game workflow. |
| 413 | `FILE_TOO_LARGE` | Upload an image no larger than 1 MB. |

Never put an account password, JWT signing secret, or Hub key in a public issue or client-side source repository.
