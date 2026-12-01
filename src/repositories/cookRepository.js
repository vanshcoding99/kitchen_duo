function createCookRepository(db) {
  async function create({ userId, recipeId, photoUrl, points }) {
    const result = await db.query(
      'INSERT INTO cooks (user_id, recipe_id, photo_url, points) VALUES ($1, $2, $3, $4) RETURNING *',
      [userId, recipeId, photoUrl, points]
    );
    return result.rows[0];
  }

  async function countForRecipe(userId, recipeId) {
    const result = await db.query(
      'SELECT COUNT(*) AS total FROM cooks WHERE user_id = $1 AND recipe_id = $2',
      [userId, recipeId]
    );
    return Number(result.rows[0].total);
  }

  // Postgres returns COUNT and SUM as text because they can exceed a JavaScript number.
  async function summaryForUser(userId) {
    const result = await db.query(
      'SELECT COUNT(*) AS cooks, COALESCE(SUM(points), 0) AS points FROM cooks WHERE user_id = $1',
      [userId]
    );
    return { cooks: Number(result.rows[0].cooks), totalPoints: Number(result.rows[0].points) };
  }

  async function topCooks(limit) {
    const result = await db.query(
      `SELECT u.email AS email, COUNT(*) AS cooks, SUM(c.points) AS points
       FROM cooks c JOIN users u ON u.id = c.user_id
       GROUP BY u.email
       ORDER BY points DESC, cooks DESC, email ASC
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  }

  async function cookDatesForUser(userId) {
    const result = await db.query('SELECT cooked_at FROM cooks WHERE user_id = $1', [userId]);
    return result.rows.map((row) => row.cooked_at);
  }

  async function cooksSince(userId, since) {
    const result = await db.query(
      'SELECT recipe_id, points, cooked_at FROM cooks WHERE user_id = $1 AND cooked_at >= $2',
      [userId, since]
    );
    return result.rows;
  }

  return { create, countForRecipe, summaryForUser, topCooks, cookDatesForUser, cooksSince };
}

module.exports = { createCookRepository };
