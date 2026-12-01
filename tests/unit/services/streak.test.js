const { calculateStreak } = require('../../../src/services/streak');

const TODAY = new Date('2026-12-10T15:00:00Z');

function days(...isoDays) {
  return isoDays.map((day) => new Date(`${day}T12:00:00Z`));
}

describe('calculateStreak', () => {
  test('no cooks means no streak', () => {
    expect(calculateStreak([], TODAY)).toEqual({ current: 0, longest: 0 });
  });

  test('a cook today counts as a streak of one', () => {
    expect(calculateStreak(days('2026-12-10'), TODAY)).toEqual({ current: 1, longest: 1 });
  });

  test('counts consecutive days ending today', () => {
    const cooks = days('2026-12-08', '2026-12-09', '2026-12-10');
    expect(calculateStreak(cooks, TODAY)).toEqual({ current: 3, longest: 3 });
  });

  test('a streak is still alive if the last cook was yesterday', () => {
    const cooks = days('2026-12-08', '2026-12-09');
    expect(calculateStreak(cooks, TODAY)).toEqual({ current: 2, longest: 2 });
  });

  test('the current streak is zero once a full day has been missed', () => {
    const cooks = days('2026-12-06', '2026-12-07');
    expect(calculateStreak(cooks, TODAY)).toEqual({ current: 0, longest: 2 });
  });

  test('several cooks on the same day count once', () => {
    const cooks = [...days('2026-12-10'), new Date('2026-12-10T20:00:00Z')];
    expect(calculateStreak(cooks, TODAY)).toEqual({ current: 1, longest: 1 });
  });

  test('longest streak can be older than the current one', () => {
    const cooks = days('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-10');
    expect(calculateStreak(cooks, TODAY)).toEqual({ current: 1, longest: 4 });
  });

  test('accepts dates given as ISO strings, in any order', () => {
    const cooks = ['2026-12-10T08:00:00Z', '2026-12-09T08:00:00Z'];
    expect(calculateStreak(cooks, TODAY)).toEqual({ current: 2, longest: 2 });
  });
});
