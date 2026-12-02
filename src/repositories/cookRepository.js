function createCookRepository(db) {
  async function create({ userId, recipeId, photoUrl, points, cookedAt }) {
    const result = await db.query(
      `INSERT INTO cooks (user_id, recipe_id, photo_url, points, cooked_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, recipeId, photoUrl, points, cookedAt]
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

  async function totalsByUser() {
    const result = await db.query(
      `SELECT c.user_id AS user_id, u.email AS email, COUNT(*) AS cooks, SUM(c.points) AS points
       FROM cooks c JOIN users u ON u.id = c.user_id
       GROUP BY c.user_id, u.email`
    );
    return result.rows.map((row) => ({
      userId: row.user_id,
      email: row.email,
      cooks: Number(row.cooks),
      points: Number(row.points),
    }));
  }

  async function historyForUser(userId) {
    const result = await db.query(
      `SELECT r.name AS name, c.points AS points, c.cooked_at AS cooked_at
       FROM cooks c JOIN recipes r ON r.id = c.recipe_id WHERE c.user_id = $1`,
      [userId]
    );
    return result.rows.map((row) => ({ label: row.name, points: row.points, at: row.cooked_at }));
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

  return { create, countForRecipe, summaryForUser, totalsByUser, historyForUser, cookDatesForUser, cooksSince };
}

module.exports = { createCookRepository };
