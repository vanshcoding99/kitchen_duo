const { AuthError } = require('../errors');
const { extractBearerToken } = require('../services/authService');

function requireAuth(authService) {
  return function checkToken(req, _res, next) {
    const token = extractBearerToken(req.get('authorization'));
    if (token === null) {
      throw new AuthError('Please log in');
    }
    req.user = authService.verifyToken(token);
    next();
  };
}

module.exports = { requireAuth };
