const crypto = require('crypto');
const { AuthError } = require('../errors');

// A constant-time comparison, so response timing does not reveal how much of a guess was right.
function keysMatch(givenKey, expectedKey) {
  const given = Buffer.from(givenKey);
  const expected = Buffer.from(expectedKey);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

function requireAdminKey(adminKey) {
  return function checkAdminKey(req, _res, next) {
    const givenKey = req.get('x-api-key');
    if (!givenKey || !keysMatch(givenKey, adminKey)) {
      throw new AuthError('Missing or wrong key');
    }
    next();
  };
}

module.exports = { requireAdminKey };
