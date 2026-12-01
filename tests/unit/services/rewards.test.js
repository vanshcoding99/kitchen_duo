const { calculateCookPoints, levelForPoints } = require('../../../src/services/rewards');
const { REWARDS } = require('../../../src/config');

const { pointRules, levels } = REWARDS;

describe('calculateCookPoints', () => {
  test('gives the base points for a repeat dish with no photo', () => {
    expect(calculateCookPoints({ hasPhoto: false, isNewDish: false }, pointRules)).toBe(10);
  });

  test('adds the photo bonus', () => {
    expect(calculateCookPoints({ hasPhoto: true, isNewDish: false }, pointRules)).toBe(15);
  });

  test('adds the new dish bonus', () => {
    expect(calculateCookPoints({ hasPhoto: false, isNewDish: true }, pointRules)).toBe(15);
  });

  test('adds both bonuses together', () => {
    expect(calculateCookPoints({ hasPhoto: true, isNewDish: true }, pointRules)).toBe(20);
  });

  test.each([
    [{ hasPhoto: 'yes', isNewDish: false }],
    [{ hasPhoto: true }],
    [{}],
  ])('rejects flags that are not true or false: %p', (flags) => {
    expect(() => calculateCookPoints(flags, pointRules)).toThrow(TypeError);
  });
});

describe('levelForPoints', () => {
  test('starts everyone at Beginner with 50 points to the next level', () => {
    expect(levelForPoints(0, levels)).toEqual({ name: 'Beginner', nextLevel: 'Home Cook', pointsToNext: 50 });
  });

  test('stays at Beginner one point below the boundary', () => {
    expect(levelForPoints(49, levels)).toEqual({ name: 'Beginner', nextLevel: 'Home Cook', pointsToNext: 1 });
  });

  test('moves up exactly at the boundary', () => {
    expect(levelForPoints(50, levels).name).toBe('Home Cook');
  });

  test('reaches Sous Chef at 150', () => {
    expect(levelForPoints(150, levels)).toEqual({ name: 'Sous Chef', nextLevel: 'Head Chef', pointsToNext: 150 });
  });

  test('has no next level at the top', () => {
    expect(levelForPoints(300, levels)).toEqual({ name: 'Head Chef', nextLevel: null, pointsToNext: 0 });
    expect(levelForPoints(10000, levels).name).toBe('Head Chef');
  });

  test.each([-1, 1.5, Number.NaN, '50'])('rejects %p points', (points) => {
    expect(() => levelForPoints(points, levels)).toThrow(RangeError);
  });
});
