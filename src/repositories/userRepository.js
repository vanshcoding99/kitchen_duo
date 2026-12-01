const { ConflictError } = require('../errors');
const { isUniqueViolation } = require('./postgresErrors');

function createUserRepository(db) {
  async function create({ email, passwordHash }) {
    try {
      const result = await db.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
        [email, passwordHash]
      );
      return result.rows[0];
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError('That email is already registered');
      }
      throw error;
    }
  }

  async function findByEmail(email) {
    const result = await db.query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    return result.rows[0] || null;
  }

  return { create, findByEmail };
}

module.exports = { createUserRepository };
