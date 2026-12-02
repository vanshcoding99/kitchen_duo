const { ConflictError } = require('../errors');
const { isUniqueViolation } = require('./postgresErrors');

const HOUSEHOLD_COLUMNS = 'h.id, h.name, h.invite_code';

function createHouseholdRepository(db) {
  async function create({ name, inviteCode }) {
    try {
      const result = await db.query(
        'INSERT INTO households (name, invite_code) VALUES ($1, $2) RETURNING id, name, invite_code',
        [name, inviteCode]
      );
      return result.rows[0];
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError('That invite code is already taken');
      }
      throw error;
    }
  }

  async function findByInviteCode(inviteCode) {
    const result = await db.query(`SELECT ${HOUSEHOLD_COLUMNS} FROM households h WHERE h.invite_code = $1`, [
      inviteCode,
    ]);
    return result.rows[0] || null;
  }

  async function findForUser(userId) {
    const result = await db.query(
      `SELECT ${HOUSEHOLD_COLUMNS} FROM users u JOIN households h ON h.id = u.household_id WHERE u.id = $1`,
      [userId]
    );
    return result.rows[0] || null;
  }

  async function countMembers(householdId) {
    const result = await db.query('SELECT COUNT(*) AS total FROM users WHERE household_id = $1', [householdId]);
    return Number(result.rows[0].total);
  }

  async function listMemberEmails(householdId) {
    const result = await db.query('SELECT email FROM users WHERE household_id = $1 ORDER BY email', [householdId]);
    return result.rows.map((row) => row.email);
  }

  async function setHousehold(userId, householdId) {
    await db.query('UPDATE users SET household_id = $1 WHERE id = $2', [householdId, userId]);
  }

  return { create, findByInviteCode, findForUser, countMembers, listMemberEmails, setHousehold };
}

module.exports = { createHouseholdRepository };
