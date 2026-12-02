const COLUMNS = 'id, title, type, target, active';

function createChallengeRepository(db) {
  async function listActive() {
    const result = await db.query(`SELECT ${COLUMNS} FROM challenges WHERE active = TRUE ORDER BY id`);
    return result.rows;
  }

  async function listAll() {
    const result = await db.query(`SELECT ${COLUMNS} FROM challenges ORDER BY id`);
    return result.rows;
  }

  async function create({ title, type, target }) {
    const result = await db.query(
      `INSERT INTO challenges (title, type, target) VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
      [title, type, target]
    );
    return result.rows[0];
  }

  async function setActive(id, active) {
    const result = await db.query(`UPDATE challenges SET active = $1 WHERE id = $2 RETURNING ${COLUMNS}`, [
      active,
      id,
    ]);
    return result.rows[0] || null;
  }

  return { listActive, listAll, create, setActive };
}

module.exports = { createChallengeRepository };
