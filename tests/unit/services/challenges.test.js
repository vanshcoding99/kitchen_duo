const { weekStart, challengeForWeek, challengeProgress } = require('../../../src/services/challenges');

const CHALLENGES = [
  { id: 'a', title: 'Cook 3 meals', type: 'cooks', target: 3 },
  { id: 'b', title: 'Try 2 new dishes', type: 'distinctDishes', target: 2 },
  { id: 'c', title: 'Earn 50 points', type: 'points', target: 50 },
];

describe('weekStart', () => {
  test('returns Monday 00:00 UTC for a day in the middle of the week', () => {
    expect(weekStart(new Date('2026-12-09T15:30:00Z')).toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });

  test('a Monday maps to itself', () => {
    expect(weekStart(new Date('2026-12-07T23:59:00Z')).toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });

  test('a Sunday belongs to the week that started the Monday before', () => {
    expect(weekStart(new Date('2026-12-13T10:00:00Z')).toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });
});

describe('challengeForWeek', () => {
  test('gives the same challenge for every day of one week', () => {
    const monday = challengeForWeek(new Date('2026-12-07T01:00:00Z'), CHALLENGES);
    const sunday = challengeForWeek(new Date('2026-12-13T23:00:00Z'), CHALLENGES);
    expect(sunday).toBe(monday);
  });

  test('moves to the next challenge the following week and wraps around', () => {
    const ids = [0, 1, 2, 3].map((week) => {
      const date = new Date(Date.UTC(2026, 11, 7 + week * 7));
      return challengeForWeek(date, CHALLENGES).id;
    });
    expect(ids[3]).toBe(ids[0]);
    expect(new Set(ids.slice(0, 3)).size).toBe(3);
  });
});

describe('challengeProgress', () => {
  const cooks = [
    { recipe_id: 1, points: 20 },
    { recipe_id: 1, points: 10 },
    { recipe_id: 2, points: 15 },
  ];

  test('counts cooks', () => {
    expect(challengeProgress(CHALLENGES[0], cooks)).toEqual({ progress: 3, target: 3, completed: true });
  });

  test('counts different dishes only once', () => {
    expect(challengeProgress(CHALLENGES[1], cooks)).toEqual({ progress: 2, target: 2, completed: true });
  });

  test('adds up points and is not complete below the target', () => {
    expect(challengeProgress(CHALLENGES[2], cooks)).toEqual({ progress: 45, target: 50, completed: false });
  });

  test('no cooks means zero progress', () => {
    expect(challengeProgress(CHALLENGES[0], [])).toEqual({ progress: 0, target: 3, completed: false });
  });

  test('rejects an unknown challenge type', () => {
    expect(() => challengeProgress({ id: 'x', type: 'flying', target: 1 }, cooks)).toThrow(/unknown challenge type/i);
  });
});
