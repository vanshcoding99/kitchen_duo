const { loadConfig } = require('../../src/config');
const { ConfigError } = require('../../src/errors');

const REQUIRED = {
  DATABASE_URL: 'postgres://localhost/test',
  ADMIN_KEY: 'admin-key',
  JWT_SECRET: 'jwt-secret',
};

describe('loadConfig', () => {
  test('uses defaults when optional settings are missing', () => {
    const config = loadConfig(REQUIRED);
    expect(config.port).toBe(3000);
    expect(config.cacheTtlMs).toBe(60000);
    expect(config.bcryptRounds).toBe(10);
    expect(config.tokenExpiry).toBe('7d');
  });

  test('reads the required secrets', () => {
    const config = loadConfig(REQUIRED);
    expect(config.databaseUrl).toBe(REQUIRED.DATABASE_URL);
    expect(config.adminKey).toBe(REQUIRED.ADMIN_KEY);
    expect(config.jwtSecret).toBe(REQUIRED.JWT_SECRET);
  });

  test('reads optional numeric settings from the environment', () => {
    const config = loadConfig({ ...REQUIRED, PORT: '8080', CACHE_TTL_MS: '5000', BCRYPT_ROUNDS: '4' });
    expect(config.port).toBe(8080);
    expect(config.cacheTtlMs).toBe(5000);
    expect(config.bcryptRounds).toBe(4);
  });

  test('treats an empty optional value as missing', () => {
    expect(loadConfig({ ...REQUIRED, PORT: '' }).port).toBe(3000);
  });

  test('lists every missing required setting in one error', () => {
    expect(() => loadConfig({})).toThrow(ConfigError);
    expect(() => loadConfig({})).toThrow('DATABASE_URL, ADMIN_KEY, JWT_SECRET');
  });

  test('rejects a port that is not a whole number', () => {
    expect(() => loadConfig({ ...REQUIRED, PORT: 'abc' })).toThrow('PORT');
    expect(() => loadConfig({ ...REQUIRED, PORT: '30.5' })).toThrow('PORT');
  });

  test.each(['0', '-1'])('rejects a cache time of %s', (value) => {
    expect(() => loadConfig({ ...REQUIRED, CACHE_TTL_MS: value })).toThrow('CACHE_TTL_MS');
  });

  test('accepts bcrypt rounds at the boundaries 4 and 15', () => {
    expect(loadConfig({ ...REQUIRED, BCRYPT_ROUNDS: '4' }).bcryptRounds).toBe(4);
    expect(loadConfig({ ...REQUIRED, BCRYPT_ROUNDS: '15' }).bcryptRounds).toBe(15);
  });

  test.each(['3', '16'])('rejects bcrypt rounds of %s', (value) => {
    expect(() => loadConfig({ ...REQUIRED, BCRYPT_ROUNDS: value })).toThrow('BCRYPT_ROUNDS');
  });

  test('exposes business limits used by validation', () => {
    const { limits } = loadConfig(REQUIRED);
    expect(limits.minPasswordLength).toBe(8);
    expect(limits.defaultServings).toBe(2);
    expect(limits.maxServings).toBe(100);
  });

  test('returns a frozen object so settings cannot change at runtime', () => {
    const config = loadConfig(REQUIRED);
    expect(Object.isFrozen(config)).toBe(true);
    expect(Object.isFrozen(config.limits)).toBe(true);
  });

  test('reads admin emails as a trimmed, lower-case list', () => {
    const config = loadConfig({ ...REQUIRED, ADMIN_EMAILS: ' Boss@Example.com ,, b@c.com ' });
    expect(config.adminEmails).toEqual(['boss@example.com', 'b@c.com']);
  });

  test('has no admin emails by default', () => {
    expect(loadConfig(REQUIRED).adminEmails).toEqual([]);
  });

  test('turns on Supabase photo storage only when both its settings are given', () => {
    expect(loadConfig(REQUIRED).supabase).toBeNull();
    const config = loadConfig({ ...REQUIRED, SUPABASE_URL: 'https://abc.supabase.co/', SUPABASE_SERVICE_KEY: 'k' });
    expect(config.supabase).toEqual({ url: 'https://abc.supabase.co', serviceKey: 'k', bucket: 'photos' });
  });

  test('refuses half of the Supabase settings', () => {
    expect(() => loadConfig({ ...REQUIRED, SUPABASE_URL: 'https://abc.supabase.co' })).toThrow(/SUPABASE_SERVICE_KEY/);
  });
});
