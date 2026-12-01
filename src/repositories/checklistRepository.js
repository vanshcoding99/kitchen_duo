function createChecklistRepository(db) {
  async function create({ code, title, userId }) {
    const result = await db.query(
      'INSERT INTO checklists (code, title, created_by) VALUES ($1, $2, $3) RETURNING id, code, title',
      [code, title, userId]
    );
    return result.rows[0];
  }

  async function findByCode(code) {
    const result = await db.query('SELECT id, code, title FROM checklists WHERE code = $1', [code]);
    return result.rows[0] || null;
  }

  async function addItem(checklistId, text) {
    const result = await db.query(
      'INSERT INTO checklist_items (checklist_id, text) VALUES ($1, $2) RETURNING id, text, checked',
      [checklistId, text]
    );
    return result.rows[0];
  }

  async function findItems(checklistId) {
    const result = await db.query(
      'SELECT id, text, checked FROM checklist_items WHERE checklist_id = $1 ORDER BY id',
      [checklistId]
    );
    return result.rows;
  }

  async function countItems(checklistId) {
    const result = await db.query('SELECT COUNT(*) AS total FROM checklist_items WHERE checklist_id = $1', [
      checklistId,
    ]);
    return Number(result.rows[0].total);
  }

  // The checklist id is part of the query, so an item from a different list can never be changed.
  async function setChecked(checklistId, itemId, checked) {
    const result = await db.query(
      'UPDATE checklist_items SET checked = $1 WHERE id = $2 AND checklist_id = $3 RETURNING id, text, checked',
      [checked, itemId, checklistId]
    );
    return result.rows[0] || null;
  }

  return { create, findByCode, addItem, findItems, countItems, setChecked };
}

module.exports = { createChecklistRepository };
