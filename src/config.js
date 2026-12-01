const { ConfigError } = require('./errors');

const REQUIRED_KEYS = ['DATABASE_URL', 'ADMIN_KEY', 'JWT_SECRET'];

const DEFAULTS = Object.freeze({
  port: 3000,
  cacheTtlMs: 60 * 1000,
  bcryptRounds: 10,
  tokenExpiry: '7d',
});

// bcrypt below 4 rounds is refused by the library; above 15 makes login too slow.
const BCRYPT_ROUNDS_RANGE = Object.freeze({ min: 4, max: 15 });

const LIMITS = Object.freeze({
  minPasswordLength: 8,
  defaultServings: 2,
  maxServings: 100,
  maxRecipeNameLength: 120,
  amountDecimals: 2,
  maxGroceryMeals: 14,
});

function readInteger(env, key, fallback, range) {
  const raw = env[key];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const value = Number(raw);
  const inRange = Number.isInteger(value) && value >= range.min && value <= range.max;
  if (!inRange) {
    throw new ConfigError(`${key} must be a whole number from ${range.min} to ${range.max}`);
  }
  return value;
}

function loadConfig(env = process.env) {
  const missing = REQUIRED_KEYS.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new ConfigError(`Missing required settings: ${missing.join(', ')}`);
  }

  const positive = { min: 1, max: Number.MAX_SAFE_INTEGER };

  return Object.freeze({
    port: readInteger(env, 'PORT', DEFAULTS.port, positive),
    databaseUrl: env.DATABASE_URL,
    adminKey: env.ADMIN_KEY,
    jwtSecret: env.JWT_SECRET,
    cacheTtlMs: readInteger(env, 'CACHE_TTL_MS', DEFAULTS.cacheTtlMs, positive),
    bcryptRounds: readInteger(env, 'BCRYPT_ROUNDS', DEFAULTS.bcryptRounds, BCRYPT_ROUNDS_RANGE),
    tokenExpiry: env.TOKEN_EXPIRY || DEFAULTS.tokenExpiry,
    limits: LIMITS,
  });
}

module.exports = { loadConfig, LIMITS };
