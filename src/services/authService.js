const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { AuthError, ConfigError } = require('../errors');

const BEARER_PREFIX = 'Bearer ';

function extractBearerToken(headerValue) {
  if (typeof headerValue !== 'string' || !headerValue.startsWith(BEARER_PREFIX)) {
    return null;
  }
  const token = headerValue.slice(BEARER_PREFIX.length).trim();
  return token || null;
}

function createAuthService({ jwtSecret, tokenExpiry, bcryptRounds }) {
  if (!jwtSecret) {
    throw new ConfigError('A JWT secret is required to sign login tokens');
  }

  async function hashPassword(password) {
    return bcrypt.hash(password, bcryptRounds);
  }

  async function verifyPassword(password, passwordHash) {
    return bcrypt.compare(password, passwordHash);
  }

  function signToken(user) {
    if (!user || user.id === undefined || !user.email) {
      throw new TypeError('A token needs a user id and email');
    }
    return jwt.sign({ id: user.id, email: user.email }, jwtSecret, { expiresIn: tokenExpiry });
  }

  function verifyToken(token) {
    try {
      const payload = jwt.verify(token, jwtSecret);
      return { id: payload.id, email: payload.email };
    } catch {
      throw new AuthError('Login expired or invalid');
    }
  }

  return { hashPassword, verifyPassword, signToken, verifyToken };
}

module.exports = { createAuthService, extractBearerToken };
