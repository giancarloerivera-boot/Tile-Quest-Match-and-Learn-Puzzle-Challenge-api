# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-17, then described by hand.

The seven tables used by the current API are `users`, `level`, `question`, `choice`, `game_session`, `seat`, and `answer`. `admin`, `player`, `puzzle`, and `game_progress` remain from the initial schema and are not used by current API models. The database-level `users.role` default is retained from that schema; the registration service explicitly assigns `PLAYER`.

### `admin`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `admin_id` | integer | no | auto number | PK | Identifier for a retained legacy administrator row. |
| `username` | character varying(100) | no |  | UNIQUE (admin_username_key) | Legacy administrator login name; not used by the current account API. |
| `password_hash` | character varying(255) | no |  |  | Legacy administrator password hash; not used by current authentication. |
| `role` | character varying(50) | no | `'ContentEditor'` |  | Role label retained for the original administrator design. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time the legacy administrator row was created. |

### `answer`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | PK | Identifier for one submitted answer. |
| `seat_id` | integer | no |  | FK REFERENCES seat(seat_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_answer_seat_question) | Player seat that submitted the answer; paired with `question_id` to prevent duplicate answers. |
| `question_id` | integer | no |  | FK REFERENCES question(question_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_answer_seat_question) | Question answered; paired with `seat_id` in the unique-answer constraint. |
| `choice_id` | integer | no |  | FK REFERENCES choice(choice_id) ON UPDATE CASCADE ON DELETE CASCADE | Selected choice for this answer. |
| `is_correct` | boolean | no | `false` |  | Server-calculated correctness result. |
| `elapsed_ms` | integer | no | `0` |  | Server-measured time between question start and answer submission, in milliseconds. |
| `points` | integer | no | `0` |  | Points awarded for the answer by server-side scoring. |
| `answered_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time the answer row was saved. |

### `choice`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `choice_id` | integer | no | auto number | PK | Identifier for a selectable answer choice. |
| `question_id` | integer | no |  | FK REFERENCES question(question_id) ON UPDATE CASCADE ON DELETE CASCADE | Question to which this choice belongs. |
| `choice_text` | character varying(255) | no |  |  | Text displayed to players for this choice. |
| `is_correct` | boolean | no | `false` |  | Marks the correct choice; question validation requires exactly one correct choice. |

### `game_progress`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `progress_id` | integer | no | auto number | PK | Identifier for retained legacy per-level player progress. |
| `player_id` | integer | no |  | FK REFERENCES player(player_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_progress_player_level) | Legacy player associated with this progress row; unique with `level_id`. |
| `level_id` | integer | no |  | FK REFERENCES level(level_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_progress_player_level) | Level tracked by this legacy progress row; unique with `player_id`. |
| `score` | integer | no | `0` |  | Score stored by the original progress design; current gameplay stores score on seats and answers. |
| `completed` | boolean | no | `false` |  | Whether the legacy player completed the level. |
| `updated_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time this legacy progress row was last updated. |

### `game_session`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | PK | Identifier for a game session. |
| `session_code` | character varying(6) | no |  | UNIQUE (game_session_session_code_key) | Six-digit code players use to join this game. |
| `status` | character varying(20) | no | `'OPEN'` |  | Game state: OPEN, RUNNING, or CLOSED. |
| `started_at` | timestamp with time zone | yes |  |  | Time the game entered RUNNING state. |
| `ended_at` | timestamp with time zone | yes |  |  | Time the game was closed. |
| `host_id` | integer | yes |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE SET NULL | User hosting the session; set null if that account is deleted. |
| `level_id` | integer | yes |  | FK REFERENCES level(level_id) ON UPDATE CASCADE ON DELETE RESTRICT | Level played in the session; deletion is restricted while a session references it. |
| `max_players` | integer | no | `30` |  | Maximum number of player seats allowed in the session. |
| `current_position` | integer | no | `0` |  | Position of the question currently active in this game. |
| `question_started_at` | timestamp with time zone | yes |  |  | Server timestamp used to measure time for the current question. |

### `level`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `level_id` | integer | no | auto number | PK | Identifier for a game level. |
| `level_number` | integer | no |  | UNIQUE (level_level_number_key) | Unique sequence number for the level. |
| `difficulty` | character varying(50) | no | `'Easy'` |  | Difficulty label shown for the level. |
| `tile_count` | integer | no | `16` |  | Number of tiles used by the level. |
| `time_limit` | integer | yes |  |  | Time limit in seconds for each question; gameplay uses its default when null. |
| `host_id` | integer | yes |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE SET NULL | Host who owns the level; set null if the account is deleted. |
| `cover_picture` | character varying(100) | yes |  |  | Server-generated filename for the uploaded level cover, or null. |

### `player`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | PK | Identifier for a retained legacy player row. |
| `player_name` | character varying(100) | no |  | UNIQUE (player_player_name_key) | Legacy player name; current player accounts use `users`. |
| `total_score` | integer | no | `0` |  | Legacy cumulative score; current game scores are stored on `seat`. |
| `current_level` | integer | no | `1` |  | Legacy player's current level number. |
| `lives` | integer | no | `3` |  | Remaining lives in the original game design. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time the legacy player row was created. |

### `puzzle`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `puzzle_id` | integer | no | auto number | PK | Identifier for a retained legacy puzzle row. |
| `level_id` | integer | no |  | FK REFERENCES level(level_id) ON UPDATE CASCADE ON DELETE CASCADE | Level associated with this original puzzle design. |
| `required_pairs` | integer | no |  |  | Number of matching tile pairs required by the original puzzle design. |

### `question`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | PK | Identifier for a quiz question. |
| `level_id` | integer | no |  | FK REFERENCES level(level_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_question_level_position) | Level containing the question; paired with `position` to order questions uniquely. |
| `question_text` | text | no |  |  | Prompt displayed to players. |
| `answer` | character varying(255) | no |  |  | Original free-text answer column retained by the schema; current multiple-choice play uses rows in `choice`. |
| `position` | integer | yes |  | UNIQUE (uq_question_level_position) | One-based question order within its level; assigned by the API. |

### `seat`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `seat_id` | integer | no | auto number | PK | Identifier for one player's participation in one game. |
| `session_id` | integer | no |  | FK REFERENCES game_session(session_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_seat_session_user); UNIQUE (uq_seat_nickname) | Game session for this seat; unique with user and nickname within the session. |
| `user_id` | integer | no |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_seat_session_user) | Account occupying this seat; a user can have only one seat per session. |
| `nickname` | character varying(100) | no |  | UNIQUE (uq_seat_nickname) | Name displayed for the player; unique within its session. |
| `score` | integer | no | `0` |  | Accumulated score for this player in this session. |
| `completed` | boolean | no | `false` |  | Whether the player answered every question in the session's level. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | PK | Identifier for an account used by authentication, levels, sessions, and seats. |
| `school_id` | character varying(50) | no |  | UNIQUE (users_school_id_key) | Unique school identifier used for login. |
| `full_name` | character varying(100) | no |  |  | Account holder's display name. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time the account was created. |
| `email` | character varying(255) | no | `''` | UNIQUE (users_email_key) | Unique account email address. |
| `role` | character varying(20) | no | `'STUDENT'` |  | Authorization role; API registration overrides the retained database default and assigns `PLAYER`. |
| `password_hash` | character varying(60) | yes |  |  | Bcrypt password hash; excluded from normal reads and API responses. |

