const { AuthError } = require('../errors');
const { validateRegistration, validateLogin } = require('./validation');
const { createLoginLimiter } = require('./loginLimiter');

// One message for both cases, so the login form cannot be used to find out which emails exist.
const LOGIN_FAILED_MESSAGE = 'Wrong email or password';

function createAccountService({
  userRepository,
  authService,
  householdService,
  limits,
  loginLimiter = createLoginLimiter({ maxFailures: limits.loginMaxFailures, windowMs: limits.loginWindowMs }),
}) {
  async function register(body) {
    const { email, password, inviteCode } = validateRegistration(body, limits);
    // The code is checked first, so a wrong or full kitchen never leaves a half-made account behind.
    const kitchenToJoin = inviteCode === null ? null : await householdService.findJoinable(inviteCode);
    const passwordHash = await authService.hashPassword(password);
    const user = await userRepository.create({ email, passwordHash });
    const household =
      kitchenToJoin === null
        ? await householdService.createFor(user)
        : await householdService.addMember(user.id, kitchenToJoin);
    return { ...user, household: { name: household.name, inviteCode: household.invite_code } };
  }

  async function checkCredentials({ email, password }) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      return null;
    }
    const passwordMatches = await authService.verifyPassword(password, user.password_hash);
    return passwordMatches ? user : null;
  }

  async function login(body) {
    const credentials = validateLogin(body);
    loginLimiter.assertAllowed(credentials.email);
    const user = await checkCredentials(credentials);
    if (user === null) {
      loginLimiter.recordFailure(credentials.email);
      throw new AuthError(LOGIN_FAILED_MESSAGE);
    }
    loginLimiter.reset(credentials.email);
    return { token: authService.signToken(user) };
  }

  return { register, login };
}

module.exports = { createAccountService };
