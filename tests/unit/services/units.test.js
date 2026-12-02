const { lookupUnit, largestUnit } = require('../../../src/services/units');

describe('lookupUnit', () => {
  test.each([
    ['cup', 'cup', 'volume'],
    ['Cups', 'cup', 'volume'],
    ['tablespoons', 'tbsp', 'volume'],
    ['tsp', 'tsp', 'volume'],
    ['millilitres', 'ml', 'volume'],
    ['L', 'l', 'volume'],
    ['grams', 'g', 'weight'],
    ['kg', 'kg', 'weight'],
    ['lbs', 'lb', 'weight'],
    ['ounces', 'oz', 'weight'],
  ])('knows %p as %p (%s)', (text, name, family) => {
    expect(lookupUnit(text)).toMatchObject({ name, family });
  });

  test('3 teaspoons make a tablespoon and 16 tablespoons make a cup', () => {
    expect(lookupUnit('tsp').factor * 3).toBeCloseTo(lookupUnit('tbsp').factor, 5);
    expect(lookupUnit('tbsp').factor * 16).toBeCloseTo(lookupUnit('cup').factor, 2);
  });

  test('returns null for units it cannot convert, like a pinch, and for no unit', () => {
    expect(lookupUnit('pinch')).toBeNull();
    expect(lookupUnit('')).toBeNull();
    expect(lookupUnit(null)).toBeNull();
  });
});

describe('largestUnit', () => {
  test('picks the biggest of the units given', () => {
    expect(largestUnit(['ml', 'cup', 'tsp']).name).toBe('cup');
    expect(largestUnit(['g', 'kg']).name).toBe('kg');
  });
});
