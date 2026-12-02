const { pageOfHistory, parsePage } = require('../../../src/services/pointsHistory');
const { ValidationError } = require('../../../src/errors');

const at = (day) => new Date(`2026-12-${day}T12:00:00Z`);
const COOKS = [
  { label: 'Dal', points: 15, at: at('08') },
  { label: 'Rice', points: 10, at: at('10') },
];
const BONUSES = [{ label: 'Weekly challenge bonus', points: 25, at: at('09') }];

describe('parsePage', () => {
  test('defaults to page 1', () => {
    expect(parsePage(undefined)).toBe(1);
  });

  test('accepts a whole number from 1', () => {
    expect(parsePage('3')).toBe(3);
  });

  test.each([['0'], ['-1'], ['1.5'], ['abc'], [['1', '2']]])('rejects %p', (value) => {
    expect(() => parsePage(value)).toThrow(ValidationError);
  });
});

describe('pageOfHistory', () => {
  test('merges cooks and bonuses, newest first', () => {
    const page = pageOfHistory({ cooks: COOKS, bonuses: BONUSES, page: 1, pageSize: 10 });
    expect(page.entries.map((entry) => [entry.kind, entry.label])).toEqual([
      ['cook', 'Rice'],
      ['challenge', 'Weekly challenge bonus'],
      ['cook', 'Dal'],
    ]);
    expect(page).toMatchObject({ page: 1, pageSize: 10, totalEntries: 3, totalPages: 1 });
  });

  test('splits into pages', () => {
    const second = pageOfHistory({ cooks: COOKS, bonuses: BONUSES, page: 2, pageSize: 2 });
    expect(second.entries.map((entry) => entry.label)).toEqual(['Dal']);
    expect(second.totalPages).toBe(2);
  });

  test('a page past the end is empty, not an error', () => {
    expect(pageOfHistory({ cooks: COOKS, bonuses: [], page: 9, pageSize: 10 }).entries).toEqual([]);
  });

  test('an empty history has zero pages', () => {
    expect(pageOfHistory({ cooks: [], bonuses: [], page: 1, pageSize: 10 })).toMatchObject({ totalEntries: 0, totalPages: 0 });
  });
});
