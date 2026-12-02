const { generateInviteCode, normalizeInviteCode, INVITE_CODE_LENGTH } = require('../../../src/services/inviteCode');
const { ValidationError } = require('../../../src/errors');

describe('generateInviteCode', () => {
  test('makes a code of the right length from easy-to-read characters', () => {
    for (let round = 0; round < 50; round += 1) {
      const code = generateInviteCode();
      expect(code).toHaveLength(INVITE_CODE_LENGTH);
      expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/);
    }
  });

  test('never uses 0, O, 1 or I, which people mix up when reading a code aloud', () => {
    const many = Array.from({ length: 200 }, generateInviteCode).join('');
    expect(many).not.toMatch(/[01IO]/);
  });

  test('uses the random number source it is given', () => {
    expect(generateInviteCode(() => 0)).toBe('AAAAAA');
  });
});

describe('normalizeInviteCode', () => {
  test('upper-cases and trims what the person typed', () => {
    expect(normalizeInviteCode('  abc234 ')).toBe('ABC234');
  });

  test('returns null when no code was given', () => {
    expect(normalizeInviteCode(undefined)).toBeNull();
    expect(normalizeInviteCode('')).toBeNull();
    expect(normalizeInviteCode('   ')).toBeNull();
  });

  test.each([['ABC'], ['ABCDEFG'], ['ABC-23'], ['ABC10O'], [42]])('rejects %p', (code) => {
    expect(() => normalizeInviteCode(code)).toThrow(ValidationError);
  });
});
