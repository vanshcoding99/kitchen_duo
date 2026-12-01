// Table names come from this fixed list, never from a request, so they are safe to put in SQL.
const COUNTED_TABLES = Object.freeze({
  recipes: 'recipes',
  ingredients: 'ingredients',
  users: 'users',
  cooks: 'cooks',
  checklists: 'checklists',
});

function createStatsRepository(db) {
  async function countRows() {
    const counts = {};
    for (const [label, table] of Object.entries(COUNTED_TABLES)) {
      const result = await db.query(`SELECT COUNT(*) AS total FROM ${table}`);
      counts[label] = Number(result.rows[0].total);
    }
    return counts;
  }

  return { countRows };
}

module.exports = { createStatsRepository };
