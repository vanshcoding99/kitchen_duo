const { parseIsoDate, toIsoDate, weekStart, weekDates } = require('../../../src/services/dates');
const { ValidationError } = require('../../../src/errors');

describe('parseIsoDate', () => {
  test('accepts a real calendar date', () => {
    expect(parseIsoDate('2026-12-07')).toBe('2026-12-07');
    expect(parseIsoDate('2028-02-29')).toBe('2028-02-29');
  });

  test.each([['2026-13-01'], ['2026-02-30'], ['2027-02-29'], ['12/07/2026'], ['2026-1-7'], [''], [20261207], [undefined]])(
    'rejects %p',
    (value) => {
      expect(() => parseIsoDate(value)).toThrow(ValidationError);
    }
  );
});

describe('toIsoDate', () => {
  test('uses the UTC day so the server time zone does not shift the date', () => {
    expect(toIsoDate(new Date('2026-12-07T23:30:00Z'))).toBe('2026-12-07');
  });
});

describe('weekStart', () => {
  test('returns the Monday of the week', () => {
    expect(toIsoDate(weekStart(new Date('2026-12-09T12:00:00Z')))).toBe('2026-12-07');
    expect(toIsoDate(weekStart(new Date('2026-12-13T12:00:00Z')))).toBe('2026-12-07');
  });
});

describe('weekDates', () => {
  test('lists Monday to Sunday for any day in the week', () => {
    expect(weekDates('2026-12-09')).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
  });

  test('crosses into the next year correctly', () => {
    const days = weekDates('2026-12-31');
    expect(days[0]).toBe('2026-12-28');
    expect(days[6]).toBe('2027-01-03');
  });
});
