const { ConflictError } = require('../errors');
const { isUniqueViolation } = require('./postgresErrors');

function createReportRepository(db) {
  async function create({ cookId, reporterId, reason, at }) {
    try {
      const result = await db.query(
        `INSERT INTO photo_reports (cook_id, reporter_id, reason, created_at)
         VALUES ($1, $2, $3, $4) RETURNING id, status`,
        [cookId, reporterId, reason, at]
      );
      return result.rows[0];
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError('You have already reported this photo');
      }
      throw error;
    }
  }

  async function findById(id) {
    const result = await db.query('SELECT id, cook_id, status FROM photo_reports WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async function findOpen() {
    const result = await db.query(
      `SELECT p.id, p.cook_id, p.reason, p.created_at, c.photo_url, r.name AS recipe, u.email AS reporter
       FROM photo_reports p
       JOIN cooks c ON c.id = p.cook_id
       JOIN recipes r ON r.id = c.recipe_id
       JOIN users u ON u.id = p.reporter_id
       WHERE p.status = 'open'
       ORDER BY p.created_at, p.id`
    );
    return result.rows;
  }

  // Hiding a photo closes every open report on it; dismissing closes only this report.
  async function resolve(report, status, at) {
    if (status === 'hidden') {
      await db.query(
        "UPDATE photo_reports SET status = 'hidden', resolved_at = $1 WHERE cook_id = $2 AND status = 'open'",
        [at, report.cook_id]
      );
      return;
    }
    await db.query('UPDATE photo_reports SET status = $1, resolved_at = $2 WHERE id = $3', [status, at, report.id]);
  }

  return { create, findById, findOpen, resolve };
}

module.exports = { createReportRepository };
