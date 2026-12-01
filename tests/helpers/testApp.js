const { createApp } = require('../../src/app');
const { loadConfig } = require('../../src/config');
const { createTestPool } = require('./testDb');

const TEST_ENV = Object.freeze({
  DATABASE_URL: 'pg-mem://in-memory',
  ADMIN_KEY: 'test-admin-key',
  JWT_SECRET: 'test-jwt-secret',
  BCRYPT_ROUNDS: '4',
});

function silentLogger() {
  return { error: jest.fn(), info: jest.fn() };
}

function buildTestApp({ db = createTestPool(), env = {}, clock } = {}) {
  const config = loadConfig({ ...TEST_ENV, ...env });
  const logger = silentLogger();
  const app = createApp({ db, config, logger, clock });
  return { app, db, config, logger };
}

module.exports = { buildTestApp, TEST_ENV };
