const path = require('path');
const { ConfigError } = require('./errors');

const REQUIRED_KEYS = ['DATABASE_URL', 'ADMIN_KEY', 'JWT_SECRET'];

const DEFAULTS = Object.freeze({
  port: 3000,
  cacheTtlMs: 60 * 1000,
  bcryptRounds: 10,
  tokenExpiry: '7d',
  uploadDir: path.join(__dirname, '..', 'uploads'),
  photoBucket: 'photos',
});

// bcrypt below 4 rounds is refused by the library; above 15 makes login too slow.
const BCRYPT_ROUNDS_RANGE = Object.freeze({ min: 4, max: 15 });

const LIMITS = Object.freeze({
  minPasswordLength: 8,
  defaultServings: 2,
  maxServings: 100,
  maxRecipeNameLength: 120,
  maxSearchLength: 60,
  amountDecimals: 2,
  maxGroceryMeals: 14,
  maxUploadBytes: 2 * 1024 * 1024,
  maxChecklistItems: 100,
  maxChecklistItemLength: 120,
  leaderboardSize: 10,
  maxHouseholdMembers: 6,
  historyPageSize: 10,
  maxChallengeTarget: 1000,
  minReportReasonLength: 3,
  maxReportReasonLength: 200,
  recentPhotosSize: 12,
  auditLogSize: 50,
  loginMaxFailures: 5,
  loginWindowMs: 15 * 60 * 1000,
});

// Ordered from lowest to highest; a cook reaches a level once they have its minPoints.
const REWARDS = Object.freeze({
  pointRules: Object.freeze({ basePoints: 10, photoBonus: 5, newDishBonus: 5 }),
  challengeBonus: 25,
  levels: Object.freeze([
    Object.freeze({ name: 'Beginner', minPoints: 0 }),
    Object.freeze({ name: 'Home Cook', minPoints: 50 }),
    Object.freeze({ name: 'Sous Chef', minPoints: 150 }),
    Object.freeze({ name: 'Head Chef', minPoints: 300 }),
  ]),
});

// One challenge is active each week; the list repeats once every challenge has had a turn.
const CHALLENGES = Object.freeze([
  Object.freeze({ id: 'cook-3', title: 'Cook 3 meals this week', type: 'cooks', target: 3 }),
  Object.freeze({ id: 'new-2', title: 'Try 2 different dishes this week', type: 'distinctDishes', target: 2 }),
  Object.freeze({ id: 'points-50', title: 'Earn 50 points this week', type: 'points', target: 50 }),
  Object.freeze({ id: 'cook-5', title: 'Cook 5 meals this week', type: 'cooks', target: 5 }),
]);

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

// "a@b.com, C@D.com" becomes ['a@b.com', 'c@d.com'].
function readEmailList(raw) {
  if (raw === undefined) {
    return Object.freeze([]);
  }
  const emails = raw.split(',').map((email) => email.trim().toLowerCase());
  return Object.freeze(emails.filter((email) => email !== ''));
}

// Photos go to Supabase Storage when both settings are given, otherwise to the server disk.
function readSupabase(env) {
  const hasUrl = Boolean(env.SUPABASE_URL);
  const hasKey = Boolean(env.SUPABASE_SERVICE_KEY);
  if (hasUrl !== hasKey) {
    throw new ConfigError('Set both SUPABASE_URL and SUPABASE_SERVICE_KEY, or neither');
  }
  if (!hasUrl) {
    return null;
  }
  return Object.freeze({
    url: env.SUPABASE_URL.replace(/\/+$/, ''),
    serviceKey: env.SUPABASE_SERVICE_KEY,
    bucket: env.SUPABASE_BUCKET || DEFAULTS.photoBucket,
  });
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
    adminEmails: readEmailList(env.ADMIN_EMAILS),
    jwtSecret: env.JWT_SECRET,
    cacheTtlMs: readInteger(env, 'CACHE_TTL_MS', DEFAULTS.cacheTtlMs, positive),
    bcryptRounds: readInteger(env, 'BCRYPT_ROUNDS', DEFAULTS.bcryptRounds, BCRYPT_ROUNDS_RANGE),
    tokenExpiry: env.TOKEN_EXPIRY || DEFAULTS.tokenExpiry,
    uploadDir: env.UPLOAD_DIR || DEFAULTS.uploadDir,
    supabase: readSupabase(env),
    limits: LIMITS,
    rewards: REWARDS,
    challenges: CHALLENGES,
  });
}

module.exports = { loadConfig, LIMITS, REWARDS, CHALLENGES };
