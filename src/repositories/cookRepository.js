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

  return { create, countForRecipe, summaryForUser };
}

module.exports = { createCookRepository };
