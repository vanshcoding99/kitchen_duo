const UNIQUE_VIOLATION = '23505';

function isUniqueViolation(error) {
  return Boolean(error) && error.code === UNIQUE_VIOLATION;
}

module.exports = { isUniqueViolation };
