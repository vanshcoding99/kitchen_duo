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

function fakeHouseholdService() {
  const kitchen = { id: 7, name: 'a kitchen', invite_code: 'ABC234' };
  return {
    findJoinable: jest.fn(async () => kitchen),
    createFor: jest.fn(async () => kitchen),
    addMember: jest.fn(async () => kitchen),
  };
}

function buildService() {
  const userRepository = fakeUserRepository();
  const householdService = fakeHouseholdService();
  const authService = createAuthService({ jwtSecret: 'test-secret', tokenExpiry: '1h', bcryptRounds: 4 });
  const service = createAccountService({ userRepository, authService, householdService, limits: LIMITS });
  return { service, userRepository, authService, householdService };
}

describe('register', () => {
  test('stores a hash, never the password itself', async () => {
    const { service, userRepository } = buildService();
    const user = await service.register({ email: 'A@B.com', password: 'password1' });
    expect(user).toEqual({ id: 1, email: 'a@b.com', household: { name: 'a kitchen', inviteCode: 'ABC234' } });
    const stored = userRepository.create.mock.calls[0][0];
    expect(stored.passwordHash).not.toBe('password1');
  });

  test('rejects a short password before hashing', async () => {
    const { service, userRepository } = buildService();
    await expect(service.register({ email: 'a@b.com', password: 'short' })).rejects.toThrow(ValidationError);
    expect(userRepository.create).not.toHaveBeenCalled();
  });
});

describe('register with an invite code', () => {
  test('checks the code before the account is created', async () => {
    const { service, userRepository, householdService } = buildService();
    householdService.findJoinable.mockRejectedValueOnce(new ValidationError('No kitchen'));
    await expect(service.register({ email: 'a@b.com', password: 'password1', inviteCode: 'ZZZZZZ' })).rejects.toThrow(
      'No kitchen'
    );
    expect(userRepository.create).not.toHaveBeenCalled();
  });

  test('joins the kitchen instead of making a new one', async () => {
    const { service, householdService } = buildService();
    await service.register({ email: 'a@b.com', password: 'password1', inviteCode: 'abc234' });
    expect(householdService.findJoinable).toHaveBeenCalledWith('ABC234');
    expect(householdService.addMember).toHaveBeenCalled();
    expect(householdService.createFor).not.toHaveBeenCalled();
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
    const expected = new AuthError('Wrong email or password');
    await expect(service.login({ email: 'a@b.com', password: 'password2' })).rejects.toThrow(expected);
    await expect(service.login({ email: 'nobody@b.com', password: 'password1' })).rejects.toThrow(expected);
  });

  test('rejects a missing password', async () => {
    const { service } = buildService();
    await expect(service.login({ email: 'a@b.com' })).rejects.toThrow(ValidationError);
  });
});
