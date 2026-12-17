# Development journey: Tile Quest Match and Learn Puzzle Challenge API

Student: Gian Carlo D. Erivera · BSCS 3-1 · Group: Group 4

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens

- Dates worked: Dec 7 to Dec 8 · Time spent: 10 Hours
- Goal: Let people register and log in, so the API knows who is calling and what role they have, instead of trusting an X-Demo-User header.
- What I built: A password_hash column on users and a seeder that gives the demo accounts a bcrypt hash. Validators for register, login and changing a role. An auth service, controller and routes for POST /auth/register, POST /auth/login and GET /auth/me. Admin routes GET /users and PATCH /users/:id/role. A demo admin account. A new Postman collection with login tokens (53 requests) that replaces the Week 11 one.
- Evidence: https://github.com/giancarloerivera-boot/Tile-Quest-Match-and-Learn-Puzzle-Challenge-api/pull/5 and https://github.com/giancarloerivera-boot/Tile-Quest-Match-and-Learn-Puzzle-Challenge-api/pull/6 · e64b382 · 2706a09 · 0d4ecfd
- Problem I hit: The password seeder failed with "Illegal arguments: string, undefined". bcrypt was being given undefined as its number of rounds.
- How I solved it: I read the error and saw it came from bcrypt, so I checked where the number of rounds comes from. The kit's password.js reads env.bcryptRounds, but my src/config/env.js did not export it. I asked my AI assistant, which pointed me to env.js. I added bcryptRounds, jwt (secret and expiresIn) and corsOrigins to env.js, and added JWT_SECRET and CORS_ORIGINS to the required keys. Then the seeder ran, and I checked in pgAdmin that every account had a hash starting with $2b$10$.
- Decision I made and why: Register never reads a role from the request. The validator has no rule for role, and the controller only uses fields that passed a rule, so a client cannot make itself an ADMIN. The cost is that every promotion has to be done by an admin. I also limited passwords to 72 bytes, because bcrypt only reads the first 72.
- Changes to my design set: users has a new password_hash column (STRING(60), nullable). I added a demo ADMIN account to the users table, because my seeded admin table is separate from users.
- What I would explain to a classmate: A wrong password and an unknown school ID must give the same 401 and the same message, so nobody can find out which accounts exist. A token has three parts, and anyone can read the payload, but nobody can change it without JWT_SECRET, because the signature would no longer match.
- AI tools: I asked Claude AI for help.

## M2 · The question bank

- Dates worked: Dec 9 · Time spent: 3 Hours
- Goal: Add nested question and choice management, safe pagination and search, server-managed uploads, and a complete Question bank Postman workflow.
- What I built: Offset pagination and the shared `{ data, meta }` response envelope. Allow-listed sorting and search for level lists. Nested question CRUD under `/levels/:id/questions`, including choices and server-assigned positions. A unique database constraint for each level/position and exactly one correct choice per question. Upload support for level covers through `PUT /levels/:id/cover`, with PNG/JPEG and 1 MB limits. `GET /levels/:id?include=questions` for eager-loaded question and choice data.
- Evidence: https://github.com/giancarloerivera-boot/Tile-Quest-Match-and-Learn-Puzzle-Challenge-api/pull/7 · 900595f · 16c34e0 · 978a449 · ac35450
- Problem I hit: Question updates could replace choices while leaving the database inconsistent if the transaction failed.
- How I solved it: I used a Sequelize transaction around question and choice writes and passed the transaction to every create, update, delete and lookup call. Choice replacement deletes and recreates the choices inside that same transaction.
- Decision I made and why: Questions cannot change after a level is used by a game, because changing the frozen question set would change gameplay results. Other hosts receive 403 before nested question operations, and a missing question or level returns the existing 404 shape.
- Changes to my design set: Added `question` and `choice` tables, `position` and `cover_picture` columns, and one-correct-choice plus level-position constraints.
- What I would explain to a classmate: Offset pagination is `offset = (page - 1) * limit`, sort names come only from an allow-list, and search values are bound as parameters. Transactions keep question and choice data consistent, eager loading avoids a query per question, and uploads keep client filenames and unsafe content out of server storage.
- AI tools: I asked Claude AI for help.

## M3 · Gameplay

- Dates worked: Dec 10 to Dec 15 · Time spent: 6 Hours
- Goal: Make the game playable: questions with a timer, answers scored by the server, and a leaderboard, so that /results shows a game with a completed player.
- What I built: A migration for `current_position` and `question_started_at` on `game_session`, and an `answer` table with UNIQUE (seat_id, question_id). The RUNNING status, with the allowed moves OPEN to RUNNING, RUNNING to CLOSED and OPEN to CLOSED. `PATCH /sessions/:code` with `current_position` to move to the next question. `GET /sessions/:code/question`, `POST /sessions/:code/answers` and `GET /sessions/:code/leaderboard`. A pure `pointsFor` function. A demo answers seeder so the answer table has rows. A "Play a whole game" Postman folder, which brings the collection to 83 requests.
- Evidence: https://github.com/giancarloerivera-boot/Tile-Quest-Match-and-Learn-Puzzle-Challenge-api/pull/8 . b7d556f
- Problem I hit: `GET /sessions/:code/question` and `GET /sessions/:code/leaderboard` answered 500, and 19 checks failed in my "Play a whole game" folder. Postman only said "Cannot read properties of undefined", which hid the real error.
- How I solved it: I ran the whole collection with newman and read the list of failures, then looked at the server log, which said `gameplayService.getQuestion is not a function`. When I changed the `leaderboard` function I had pasted over the whole `gameplay.service.js` file, so the other functions were gone. I restored the file from an earlier commit, kept the new rank code, and then `npm run check` showed lines I and J green. I learned to read the server log first and to check with `git diff` before I commit.
- Decision I made and why: The server measures the time from `question_started_at`, and the client sends only `question_id` and `choice_id`, because anything a client sends can be edited. The cost is that a slow network counts against the player. Points are added with `increment` inside the same transaction as the answer, so two answers at once cannot lose points. A player is completed when they answered every question of the level. Wrong or late answers score 0, and I wrote the formula in the README.
- Changes to my design set: New table `answer`. New columns `current_position` and `question_started_at` on `game_session`. A third game status, RUNNING. New endpoints for the question, the answers and the leaderboard. No Week 7 endpoint changes or removals are recorded for this milestone.
- What I would explain to a classmate: Why the server decides the time and the score, and why UNIQUE (seat_id, question_id) gives one answer per player per question: the database answers 409 even if two requests arrive at the same time. Ties share a rank, so the ranks go 1, 2, 2, 4.
- AI tools: I used GitHub Copilot in VS Code to write the first version of the gameplay code and the Postman folder, and Claude to review the code and help find the 500 error. I tested the endpoints and I can explain every line.

## M4 · Automated tests and server preparation
- Dates worked: Not recorded · Time spent: 4 hours
- Goal: Prepare the server for deployment and cover the API with automated tests.
- What I built: helmet, CORS allow-list and trust proxy in app.js; DATABASE_URL and optional SSL in env.js; start:render script; Jest setup with a separate _test database; unit tests in tests/unit/ and HTTP tests in tests/api/ (auth, levels and questions, gameplay).
- Evidence: PR #9 (deploy-prep) and PR #10 (tests) on my repository · fb8d175, 34f8c45, 610653b
- Problem I hit: The boundary test for pointsFor failed because an answer at exactly the time limit (20,000 ms) returned 0.
- How I solved it: The test found the bug. I decided the limit itself counts as on time, so I changed the guard from >= to > in pointsFor. At 20,000 ms it now gives 500 points, and 20,001 ms gives 0.
- Decision I made and why: Counting the limit as on time matches the module's formula and its "1 ms late gives 0" rule. The cost is that a player at the last moment still gets half the base points.
- Changes to my design set: none
- What I would explain to a classmate: HTTP tests use a separate test database, so resetting test data does not delete a developer's local game data.
- AI tools: Copilot drafted some of the tests. I reviewed them, decided the boundary rule, and can explain every line.

## M5 · API documentation and deployment

- Dates worked: Dec 17, 2026 · Time spent: 5 hours
- Goal: Document every API endpoint and prepare the service for deployment.
- What I built: Mounted the docs routes before authentication middleware. Expanded the OpenAPI 3 document to cover the API routes, request fields, validation limits, authentication, and response schemas. Added the matching API documentation tests and local Swagger/OpenAPI and Render setup instructions to the README.
- Evidence: Local Swagger UI at `/api/v1/docs/` and the OpenAPI document at `/api/v1/openapi.json`.
- Problem I hit: The docs route was not mounted, and the OpenAPI file was still a starter with placeholder data and only a few endpoints.
- How I solved it: Mounted the existing docs router and documented the current routes using their validators and response objects. Added a test that checks the documented operation list against the API routes.
- Decision I made and why: I did not push or merge a branch, so I did not create a Render deployment or claim a live URL. Deployment and the live API checks remain to be done.
- Changes to my design set: none
- What I would explain to a classmate: OpenAPI describes request and response shapes in a tool-readable format. Swagger UI uses that same contract to let a developer authorize and try requests.
- AI tools: Copilot helped update the OpenAPI document and tests; I checked the documented paths and field limits against the route validators and controllers.

## M6 · The SE1 portfolio and the release

- Dates worked: Dec 17, 2026 · Time spent: 5 hours
- Goal: Explain the built API and its design clearly enough for assessment, maintenance, and the SE2 frontend handoff.
- What I built: Completed the technical specification, user guide, and SE2 handoff. Generated the data dictionary from the migrated PostgreSQL schema and the endpoint reference from the OpenAPI contract. Added six SVG diagrams for the use cases, classes, answer flow, game activity, data relationships, and request architecture. Added npm scripts to regenerate both references and updated the changelog.
- Evidence: Local files in `docs/`, the generated references, and the six diagrams. Jest passes 37 tests in 9 suites with 77.22% line coverage. The work remains local at the user's request; no commit, push, or GitHub release was made.
- Problem I hit: The starter documents had placeholders and did not describe the actual built API. The database also retains four tables from an earlier design that are not used by the current API.
- How I solved it: Checked the current routes, OpenAPI file, Sequelize schema, and migrations. Generated the references from their source data, described the retained legacy tables accurately, and drew diagrams from the implemented relationships and request flow.
- Decision I made and why: Keep OpenAPI and the database schema as the source for generated references, and keep the field/table descriptions in the generated dictionary so they survive regeneration. The documentation distinguishes current API tables from retained legacy tables.
- Changes to my design set: No runtime database changes. Added portfolio documentation, generated references, diagram assets, changelog details, and documentation-generation scripts.
- What I would explain to a classmate: The generated API reference comes from the same OpenAPI file used by Swagger UI, while the data dictionary is generated from PostgreSQL; hand-written descriptions explain the meaning of each persisted field.
- AI tools: Copilot assisted in preparing the documentation and diagrams; repository routes, models, migrations, and the OpenAPI contract were used to check the technical details.

## M7 · The Test Report

- Dates worked: Dec 17, 2026 · Time spent: 5 hours
- Goal: Record what the API tests demonstrate, what remains untested, and the evidence available for the SE1 test report.
- What I built: Prepared the test report in `docs/Erivera, Gian Carlo D_TestReport.pdf`. Recorded the 37 passing Jest tests across 9 suites, the 74.75% statement, 47.98% branch, 70.96% function, and 77.22% line coverage, plus the test plan, coverage analysis, historical defects, CI status, and live probe results.
- Evidence: `npm run test:coverage` passed 37/37 tests on the local build. Read-only live checks returned 200 for `/health`, `/game-info`, `/docs/`, and `/openapi.json`; `/results` without its Hub key returned 401 `HUB_KEY_REQUIRED`. Allowed/unlisted CORS and malformed JSON checks also matched the expected responses. The latest observed GitHub Actions run on `main` succeeded for `66ee742`, but its scorecard only reported A–G and it is not the local HEAD.
- Problem I hit: Postman/Newman was not run, no live credentials or Hub key were available for authenticated gameplay/results, and screenshots from the user's screen were not available. The full local `npm run check` was not run because its database reset would erase the configured development database.
- How I solved it: Ran the Jest coverage suite against its isolated test database, inspected the Postman collection without claiming execution, and used only read-only or invalid-body live probes. Unavailable manual, authenticated, and screenshot evidence is marked as not run rather than reported as passing.
- Decision I made and why: Keep planned tests distinct from executed tests. Coverage shows which code ran, not whether all behavior is correct; the two lowest-coverage files are unused legacy code, while the active Hub route and middleware have HTTP coverage.
- Changes to my design set: No API or database design changes. Added the test report as a documentation deliverable.
- What I would explain to a classmate: Supertest exercises HTTP routes against a separate test database, while unit tests mock repositories to isolate business rules. A passing automated suite does not replace manual collection runs, authenticated live smoke tests, or screenshots.
- AI tools: Copilot assisted with organizing the test evidence and drafting the report; the reported automated and live results came from command output and direct HTTP responses.
