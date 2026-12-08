# Development journey: [your game title] API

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


## M2 · The question bank

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
