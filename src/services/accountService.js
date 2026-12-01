const { AuthError } = require('../errors');
const { validateRegistration, validateLogin } = require('./validation');

// One message for both cases, so the login form cannot be used to find out which emails exist.
const LOGIN_FAILED_MESSAGE = 'Wrong email or password';

function createAccountService({ userRepository, authService, limits }) {
  async function register(body) {
    const { email, password } = validateRegistration(body, limits);
    const passwordHash = await authService.hashPassword(password);
    return userRepository.create({ email, passwordHash });
  }

  async function login(body) {
    const { email, password } = validateLogin(body);
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new AuthError(LOGIN_FAILED_MESSAGE);
    }
    const passwordMatches = await authService.verifyPassword(password, user.password_hash);
    if (!passwordMatches) {
      throw new AuthError(LOGIN_FAILED_MESSAGE);
    }
    return { token: authService.signToken(user) };
  }

  return { register, login };
}

module.exports = { createAccountService };
