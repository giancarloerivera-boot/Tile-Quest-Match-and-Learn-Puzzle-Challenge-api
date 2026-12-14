// A database rule was broken -> what the client should hear.
// The key is the constraint name. PostgreSQL names a UNIQUE column "<table>_<column>_key"
// and a foreign key "<table>_<column>_fkey" when the migration does not name it.
// A constraint that is not listed here still answers 409, with the code CONFLICT.
module.exports = {
  uq_seat_nickname: {
    status: 409,
    code: 'NICKNAME_TAKEN',
    message: 'That nickname is already used in this game.',
  },
  uq_seat_session_user: {
    status: 409,
    code: 'ALREADY_JOINED',
    message: 'This account already has a seat in this game.',
  },
  game_session_level_id_fkey: {
    status: 409,
    code: 'LEVEL_IN_USE',
    message: 'This level is used by a game and cannot be deleted.',
  },
  users_school_id_key: {
    status: 409,
    code: 'SCHOOL_ID_TAKEN',
    message: 'An account with that school ID already exists.',
  },
  users_email_key: {
    status: 409,
    code: 'EMAIL_TAKEN',
    message: 'An account with that email already exists.',
  },
    uq_question_level_position: {
    status: 409,
    code: 'POSITION_TAKEN',
    message: 'Another request just added a question to this level. Try again.',
  },
    uq_answer_seat_question: {
      status: 409,
      code: 'ALREADY_ANSWERED',
      message: 'This player already answered this question.',
    },
};