function createAuditRepository(db) {
  async function record({ actor, action, details, at }) {
    await db.query('INSERT INTO audit_log (actor, action, details, created_at) VALUES ($1, $2, $3, $4)', [
      actor,
      action,
      details,
      at,
    ]);
  }

  async function recent(limit) {
    const result = await db.query(
      'SELECT id, actor, action, details, created_at FROM audit_log ORDER BY created_at DESC, id DESC LIMIT $1',
      [limit]
    );
    return result.rows.map((row) => ({
      id: row.id,
      actor: row.actor,
      action: row.action,
      details: row.details,
      at: row.created_at,
    }));
  }

  return { record, recent };
}

module.exports = { createAuditRepository };
