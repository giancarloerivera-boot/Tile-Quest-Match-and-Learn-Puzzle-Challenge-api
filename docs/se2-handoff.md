# SE2 handoff: building the Tile Quest frontend

## Connection

| Item | Value |
|---|---|
| Production base URL | `https://tilequest-api-erivera-sg.onrender.com/api/v1` |
| Local base URL | `http://localhost:3001/api/v1` |
| Contract | OpenAPI 3 at `/openapi.json`; Swagger UI at `/docs/`; human-readable [API reference](api-reference.md) |
| CORS | Set `CORS_ORIGINS` on the API to the exact deployed frontend origin. For local development, the example config permits `http://localhost:5173`. Do not use `*`. |
| Login | Call `POST /auth/login`; send the returned JWT as `Authorization: Bearer <token>`. Handle 401 by returning to login; tokens expire according to `JWT_EXPIRES_IN` (default `1h`). |
| First request | The free Render service may sleep after inactivity. Allow for a cold start, and show a retry/loading state rather than treating a slow first response as an invalid account. |

Use the API contract for field names and status codes. JSON errors have the form `{"error":{"code":"...","message":"..."}}`. List responses use `{ "data": [...], "meta": { "page", "limit", "total", "pages" } }`.

## Screens and endpoint flows

| Screen or flow | Endpoints |
|---|---|
| Sign up and sign in | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Player lobby and join | `GET /sessions/{code}`, `POST /sessions/{code}/players` |
| Play and results | `GET /sessions/{code}/question`, `POST /sessions/{code}/answers`, `GET /sessions/{code}/leaderboard` |
| Host level editor | `GET /levels`, `POST /levels`, `GET /levels/{id}`, `PATCH /levels/{id}`, `DELETE /levels/{id}`, `PUT /levels/{id}/cover`, and the nested question endpoints |
| Host game controls | `POST /sessions`, `PATCH /sessions/{code}`, `GET /sessions/{code}` |
| Admin account management | `GET /users`, `PATCH /users/{id}/role` |

The host must advance questions in order by setting `current_position` to the next position. The API controls timing and scoring; never calculate or submit authoritative scores in the frontend. Questions returned to players omit the correct-choice flag.

## Known limits and the SE2 backlog

1. The API uses bearer tokens and does not provide refresh-token or cookie-session endpoints; the frontend must handle token expiry and reauthentication.
2. The API does not publish live game events. Poll the session/question/leaderboard endpoints at a reasonable interval and stop polling after the session closes.
3. Uploaded cover pictures are stored on the service filesystem without a persistent disk configured in the Render blueprint; treat them as replaceable assets, not durable user data.
4. The frontend origin must be explicitly configured in the API's `CORS_ORIGINS` environment variable before browser requests will work in production.
5. Session results are read by the Library Game Hub with its separate `X-Hub-Key`; the browser must not receive or store that key.

## Local development

Start the API with `npm run dev` after applying migrations. The sample frontend origin is `http://localhost:5173`. Use the demo credentials documented in the repository README only against a local seeded database; do not ship them in the frontend.
