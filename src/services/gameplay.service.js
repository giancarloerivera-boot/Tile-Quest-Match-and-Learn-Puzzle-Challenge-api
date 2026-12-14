async function leaderboard(code, limit) {
  const session = await findSession(code);
  const rows = await gameplayRepository.leaderboard(session.session_id, limit);
  // Ties share a rank and the next rank skips: 1, 2, 2, 4.
  return rows.map((row, index) => {
    const firstWithSameScore = rows.findIndex((other) => other.score === row.score);
    return { ...row, rank: firstWithSameScore + 1 };
  });
}