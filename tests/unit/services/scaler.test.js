const { scalingFactor, scaleAmount, scaleIngredients } = require('../../../src/services/scaler');
const { ValidationError } = require('../../../src/errors');

describe('scalingFactor', () => {
  test('doubles when servings double', () => {
    expect(scalingFactor(4, 8)).toBe(2);
  });

  test('halves when servings halve', () => {
    expect(scalingFactor(4, 2)).toBe(0.5);
  });

  test('is 1 when servings are unchanged', () => {
    expect(scalingFactor(3, 3)).toBe(1);
  });

  test.each([
    [0, 4],
    [4, 0],
    [-2, 4],
    [4, -2],
    [Number.NaN, 4],
    [4, Number.POSITIVE_INFINITY],
  ])('rejects servings %p -> %p', (from, to) => {
    expect(() => scalingFactor(from, to)).toThrow(ValidationError);
  });
});

describe('scaleAmount', () => {
  test('multiplies and rounds to 2 decimal places', () => {
    expect(scaleAmount(1, 1 / 3)).toBe(0.33);
  });

  test('keeps a missing amount as null, for items like "salt to taste"', () => {
    expect(scaleAmount(null, 2)).toBeNull();
  });

  test('accepts amounts stored as numeric strings, which is how Postgres returns NUMERIC', () => {
    expect(scaleAmount('1.5', 2)).toBe(3);
  });

  test('keeps zero as zero', () => {
    expect(scaleAmount(0, 5)).toBe(0);
  });

  test('uses the number of decimals it is given', () => {
    expect(scaleAmount(1, 1 / 3, 1)).toBe(0.3);
  });

  test('rejects an amount that is not a number', () => {
    expect(() => scaleAmount('a pinch', 2)).toThrow(ValidationError);
  });
});

describe('scaleIngredients', () => {
  const ingredients = [
    { item: 'paneer', amount: 200, unit: 'g' },
    { item: 'butter', amount: '2', unit: 'tbsp' },
    { item: 'salt', amount: null, unit: 'to taste' },
  ];

  test('scales every ingredient from 4 to 6 servings', () => {
    expect(scaleIngredients(ingredients, 4, 6)).toEqual([
      { item: 'paneer', amount: 300, unit: 'g' },
      { item: 'butter', amount: 3, unit: 'tbsp' },
      { item: 'salt', amount: null, unit: 'to taste' },
    ]);
  });

  test('does not change the list it was given', () => {
    const copy = JSON.parse(JSON.stringify(ingredients));
    scaleIngredients(ingredients, 4, 8);
    expect(ingredients).toEqual(copy);
  });

  test('returns an empty list for a recipe with no ingredients', () => {
    expect(scaleIngredients([], 4, 8)).toEqual([]);
  });

  test('scales down to a single serving', () => {
    expect(scaleIngredients([{ item: 'rice', amount: 2, unit: 'cups' }], 4, 1)).toEqual([
      { item: 'rice', amount: 0.5, unit: 'cups' },
    ]);
  });

  test('rejects something that is not a list', () => {
    expect(() => scaleIngredients(null, 4, 8)).toThrow(ValidationError);
  });
});
