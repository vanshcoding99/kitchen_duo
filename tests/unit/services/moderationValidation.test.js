const {
  validateChallengeInput,
  validateActiveFlag,
  validateReport,
  validateResolution,
} = require('../../../src/services/moderationValidation');
const { LIMITS } = require('../../../src/config');
const { ValidationError } = require('../../../src/errors');

describe('validateChallengeInput', () => {
  test('trims the title and keeps the type and target', () => {
    expect(validateChallengeInput({ title: ' Cook 4 meals ', type: 'cooks', target: 4 }, LIMITS)).toEqual({
      title: 'Cook 4 meals',
      type: 'cooks',
      target: 4,
    });
  });

  test('accepts every kind of challenge the app can measure', () => {
    for (const type of ['cooks', 'distinctDishes', 'points']) {
      expect(validateChallengeInput({ title: 'x', type, target: 1 }, LIMITS).type).toBe(type);
    }
  });

  test('accepts the largest target and rejects one past it', () => {
    expect(validateChallengeInput({ title: 'x', type: 'points', target: LIMITS.maxChallengeTarget }, LIMITS).target).toBe(
      LIMITS.maxChallengeTarget
    );
    expect(() => validateChallengeInput({ title: 'x', type: 'points', target: LIMITS.maxChallengeTarget + 1 }, LIMITS)).toThrow(
      ValidationError
    );
  });

  test.each([
    [{ type: 'cooks', target: 3 }],
    [{ title: '  ', type: 'cooks', target: 3 }],
    [{ title: 'x', type: 'flying', target: 3 }],
    [{ title: 'x', type: 'cooks', target: 0 }],
    [{ title: 'x', type: 'cooks', target: 2.5 }],
    [{ title: 'x'.repeat(200), type: 'cooks', target: 3 }],
  ])('rejects %p', (body) => {
    expect(() => validateChallengeInput(body, LIMITS)).toThrow(ValidationError);
  });
});

describe('validateActiveFlag', () => {
  test('accepts true and false only', () => {
    expect(validateActiveFlag({ active: false })).toBe(false);
    expect(() => validateActiveFlag({ active: 'no' })).toThrow(ValidationError);
  });
});

describe('validateReport', () => {
  test('trims the reason', () => {
    expect(validateReport({ reason: '  not food  ' }, LIMITS)).toBe('not food');
  });

  test('needs a reason of a sensible length', () => {
    expect(() => validateReport({ reason: 'no' }, LIMITS)).toThrow(ValidationError);
    expect(() => validateReport({ reason: 'x'.repeat(LIMITS.maxReportReasonLength + 1) }, LIMITS)).toThrow(ValidationError);
    expect(() => validateReport({}, LIMITS)).toThrow(ValidationError);
  });
});

describe('validateResolution', () => {
  test('turns the action into the new status', () => {
    expect(validateResolution({ action: 'hide' })).toBe('hidden');
    expect(validateResolution({ action: 'dismiss' })).toBe('dismissed');
  });

  test('rejects any other action', () => {
    expect(() => validateResolution({ action: 'delete' })).toThrow(ValidationError);
  });
});
