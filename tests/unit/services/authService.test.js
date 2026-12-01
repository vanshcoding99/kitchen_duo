const jwt = require('jsonwebtoken');
const { createAuthService, extractBearerToken } = require('../../../src/services/authService');
const { AuthError, ConfigError } = require('../../../src/errors');

const SETTINGS = { jwtSecret: 'test-secret', tokenExpiry: '1h', bcryptRounds: 4 };

describe('extractBearerToken', () => {
  test('returns the token after "Bearer "', () => {
    expect(extractBearerToken('Bearer abc.def.ghi')).toBe('abc.def.ghi');
  });

  test.each([undefined, '', 'abc.def.ghi', 'Basic abc', 'Bearer ', 'bearer abc'])('returns null for %p', (header) => {
    expect(extractBearerToken(header)).toBeNull();
  });
});

describe('createAuthService', () => {
  const auth = createAuthService(SETTINGS);

  test('refuses to start without a JWT secret', () => {
    expect(() => createAuthService({ ...SETTINGS, jwtSecret: '' })).toThrow(ConfigError);
  });

  test('hashes a password so the stored value is not the password', async () => {
    const hash = await auth.hashPassword('password1');
    expect(hash).not.toBe('password1');
    expect(hash.startsWith('$2')).toBe(true);
  });

  test('verifies the right password and rejects a wrong one', async () => {
    const hash = await auth.hashPassword('password1');
    await expect(auth.verifyPassword('password1', hash)).resolves.toBe(true);
    await expect(auth.verifyPassword('password2', hash)).resolves.toBe(false);
  });

  test('a token round-trips the user id and email', () => {
    const token = auth.signToken({ id: 7, email: 'a@b.com' });
    expect(auth.verifyToken(token)).toEqual({ id: 7, email: 'a@b.com' });
  });

  test('rejects signing a token without a user id', () => {
    expect(() => auth.signToken({ email: 'a@b.com' })).toThrow(TypeError);
  });

  test('rejects a token signed with another secret', () => {
    const forged = jwt.sign({ id: 1, email: 'a@b.com' }, 'another-secret');
    expect(() => auth.verifyToken(forged)).toThrow(AuthError);
  });

  test('rejects an expired token', () => {
    const expired = jwt.sign({ id: 1, email: 'a@b.com' }, SETTINGS.jwtSecret, { expiresIn: -10 });
    expect(() => auth.verifyToken(expired)).toThrow('Login expired or invalid');
  });

  test('rejects text that is not a token', () => {
    expect(() => auth.verifyToken('not-a-token')).toThrow(AuthError);
  });
});
