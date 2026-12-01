const { createAccountService } = require('../../../src/services/accountService');
const { createAuthService } = require('../../../src/services/authService');
const { LIMITS } = require('../../../src/config');
const { AuthError, ValidationError } = require('../../../src/errors');

function fakeUserRepository() {
  const users = [];
  return {
    create: jest.fn(async ({ email, passwordHash }) => {
      const user = { id: users.length + 1, email, password_hash: passwordHash };
      users.push(user);
      return { id: user.id, email };
    }),
    findByEmail: jest.fn(async (email) => users.find((user) => user.email === email) || null),
  };
}

function buildService() {
  const userRepository = fakeUserRepository();
  const authService = createAuthService({ jwtSecret: 'test-secret', tokenExpiry: '1h', bcryptRounds: 4 });
  const service = createAccountService({ userRepository, authService, limits: LIMITS });
  return { service, userRepository, authService };
}

describe('register', () => {
  test('stores a hash, never the password itself', async () => {
    const { service, userRepository } = buildService();
    const user = await service.register({ email: 'A@B.com', password: 'password1' });
    expect(user).toEqual({ id: 1, email: 'a@b.com' });
    const stored = userRepository.create.mock.calls[0][0];
    expect(stored.passwordHash).not.toBe('password1');
  });

  test('rejects a short password before hashing', async () => {
    const { service, userRepository } = buildService();
    await expect(service.register({ email: 'a@b.com', password: 'short' })).rejects.toThrow(ValidationError);
    expect(userRepository.create).not.toHaveBeenCalled();
  });
});

describe('login', () => {
  test('returns a token that identifies the user', async () => {
    const { service, authService } = buildService();
    await service.register({ email: 'a@b.com', password: 'password1' });
    const { token } = await service.login({ email: 'A@B.com ', password: 'password1' });
    expect(authService.verifyToken(token)).toEqual({ id: 1, email: 'a@b.com' });
  });

  test('gives the same error for a wrong password and an unknown email', async () => {
    const { service } = buildService();
    await service.register({ email: 'a@b.com', password: 'password1' });
    const wrongPassword = service.login({ email: 'a@b.com', password: 'password2' });
    const unknownEmail = service.login({ email: 'nobody@b.com', password: 'password1' });
    await expect(wrongPassword).rejects.toThrow(new AuthError('Wrong email or password'));
    await expect(unknownEmail).rejects.toThrow(new AuthError('Wrong email or password'));
  });

  test('rejects a missing password', async () => {
    const { service } = buildService();
    await expect(service.login({ email: 'a@b.com' })).rejects.toThrow(ValidationError);
  });
});
