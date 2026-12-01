const { TooManyRequestsError } = require('../errors');

// Counts recent failed logins per email, in memory.
// Good enough for one server; a shared store such as Redis would be needed to run several.
function createLoginLimiter({ maxFailures, windowMs, now = Date.now }) {
  const failuresByKey = new Map();

  function recentFailures(key) {
    const cutoff = now() - windowMs;
    const recent = (failuresByKey.get(key) || []).filter((time) => time > cutoff);
    if (recent.length === 0) {
      failuresByKey.delete(key);
    } else {
      failuresByKey.set(key, recent);
    }
    return recent;
  }

  function assertAllowed(key) {
    if (recentFailures(key).length >= maxFailures) {
      throw new TooManyRequestsError('Too many failed logins, try again later');
    }
  }

  function recordFailure(key) {
    failuresByKey.set(key, [...recentFailures(key), now()]);
  }

  function reset(key) {
    failuresByKey.delete(key);
  }

  return { assertAllowed, recordFailure, reset };
}

module.exports = { createLoginLimiter };
