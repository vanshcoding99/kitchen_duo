const crypto = require('crypto');
const { AuthError, ForbiddenError } = require('../errors');
const { extractBearerToken } = require('../services/authService');

// A constant-time comparison, so response timing does not reveal how much of a guess was right.
function keysMatch(givenKey, expectedKey) {
  const given = Buffer.from(givenKey);
  const expected = Buffer.from(expectedKey);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

function isAdminEmail(email, adminEmails) {
  return typeof email === 'string' && adminEmails.includes(email.toLowerCase());
}

// Admins are people whose email is in ADMIN_EMAILS. The admin key still works for scripts such as the seed.
// req.admin.actor records who acted, for the audit log.
function requireAdmin({ adminKey, authService, adminEmails }) {
  return function checkAdmin(req, _res, next) {
    const givenKey = req.get('x-api-key');
    if (givenKey !== undefined) {
      if (!keysMatch(givenKey, adminKey)) {
        throw new AuthError('Missing or wrong key');
      }
      req.admin = { actor: 'admin key' };
      next();
      return;
    }

    const token = extractBearerToken(req.get('authorization'));
    if (token === null) {
      throw new AuthError('Log in as an admin or send the admin key');
    }
    const user = authService.verifyToken(token);
    if (!isAdminEmail(user.email, adminEmails)) {
      throw new ForbiddenError('Only admins can do this');
    }
    req.user = user;
    req.admin = { actor: user.email };
    next();
  };
}

module.exports = { requireAdmin, isAdminEmail };
