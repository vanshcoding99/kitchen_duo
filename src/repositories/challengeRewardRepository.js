const BONUS_LABEL = 'Weekly challenge bonus';

function createChallengeRewardRepository(db) {
  // The UNIQUE (user_id, week_start) rule means two cooks at the same moment still give one bonus.
  async function award({ userId, weekStart, challengeId, points, awardedAt }) {
    const result = await db.query(
      `INSERT INTO challenge_rewards (user_id, week_start, challenge_id, points, awarded_at)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id`,
      [userId, weekStart, challengeId, points, awardedAt]
    );
    return result.rows.length > 0;
  }

  async function hasAward(userId, weekStart) {
    const result = await db.query('SELECT id FROM challenge_rewards WHERE user_id = $1 AND week_start = $2', [
      userId,
      weekStart,
    ]);
    return result.rows.length > 0;
  }

  async function totalForUser(userId) {
    const result = await db.query('SELECT COALESCE(SUM(points), 0) AS total FROM challenge_rewards WHERE user_id = $1', [
      userId,
    ]);
    return Number(result.rows[0].total);
  }

  async function totalsByUser() {
    const result = await db.query('SELECT user_id, SUM(points) AS total FROM challenge_rewards GROUP BY user_id');
    return new Map(result.rows.map((row) => [row.user_id, Number(row.total)]));
  }

  async function historyForUser(userId) {
    const result = await db.query('SELECT points, awarded_at FROM challenge_rewards WHERE user_id = $1', [userId]);
    return result.rows.map((row) => ({ label: BONUS_LABEL, points: row.points, at: row.awarded_at }));
  }

  return { award, hasAward, totalForUser, totalsByUser, historyForUser };
}

module.exports = { createChallengeRewardRepository };
