const { createLoginLimiter } = require('../../../src/services/loginLimiter');
const { TooManyRequestsError } = require('../../../src/errors');

function buildLimiter(startTime = 0) {
  const clock = { now: startTime };
  const limiter = createLoginLimiter({ maxFailures: 3, windowMs: 1000, now: () => clock.now });
  return { limiter, clock };
}

function failTimes(limiter, key, times) {
  for (let count = 0; count < times; count += 1) {
    limiter.recordFailure(key);
  }
}

describe('createLoginLimiter', () => {
  test('allows an email that has not failed yet', () => {
    const { limiter } = buildLimiter();
    expect(() => limiter.assertAllowed('a@example.com')).not.toThrow();
  });

  test('allows failures up to the limit minus one', () => {
    const { limiter } = buildLimiter();
    failTimes(limiter, 'a@example.com', 2);
    expect(() => limiter.assertAllowed('a@example.com')).not.toThrow();
  });

  test('blocks an email once it reaches the failure limit', () => {
    const { limiter } = buildLimiter();
    failTimes(limiter, 'a@example.com', 3);
    expect(() => limiter.assertAllowed('a@example.com')).toThrow(TooManyRequestsError);
  });

  test('the error message tells the user to wait', () => {
    const { limiter } = buildLimiter();
    failTimes(limiter, 'a@example.com', 3);
    expect(() => limiter.assertAllowed('a@example.com')).toThrow(/try again later/i);
  });

  test('one email being blocked does not block another', () => {
    const { limiter } = buildLimiter();
    failTimes(limiter, 'a@example.com', 3);
    expect(() => limiter.assertAllowed('b@example.com')).not.toThrow();
  });

  test('failures older than the window stop counting', () => {
    const { limiter, clock } = buildLimiter();
    failTimes(limiter, 'a@example.com', 3);
    clock.now = 1001;
    expect(() => limiter.assertAllowed('a@example.com')).not.toThrow();
  });

  test('reset clears the failures for an email', () => {
    const { limiter } = buildLimiter();
    failTimes(limiter, 'a@example.com', 3);
    limiter.reset('a@example.com');
    expect(() => limiter.assertAllowed('a@example.com')).not.toThrow();
  });
});
