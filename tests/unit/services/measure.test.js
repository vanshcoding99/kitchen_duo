const { parseMeasure, describeIngredient } = require('../../../src/services/measure');

describe('parseMeasure', () => {
  test.each([
    ['2 cups', { amount: 2, unit: 'cups' }],
    ['1.5 tbsp', { amount: 1.5, unit: 'tbsp' }],
    ['.5 tsp', { amount: 0.5, unit: 'tsp' }],
    ['1/2 cup', { amount: 0.5, unit: 'cup' }],
    ['1 1/2 cups', { amount: 1.5, unit: 'cups' }],
    ['400g', { amount: 400, unit: 'g' }],
    ['3', { amount: 3, unit: null }],
  ])('reads "%s"', (text, expected) => {
    expect(parseMeasure(text)).toEqual(expected);
  });

  test('lower-cases and trims the text', () => {
    expect(parseMeasure('  2 CUPS ')).toEqual({ amount: 2, unit: 'cups' });
  });

  test('keeps words without a number as the unit', () => {
    expect(parseMeasure('Pinch')).toEqual({ amount: null, unit: 'pinch' });
  });

  test('keeps a range as text instead of guessing', () => {
    expect(parseMeasure('1-2 cloves')).toEqual({ amount: null, unit: '1-2 cloves' });
  });

  test.each([undefined, null, '', '   '])('returns nulls for empty input %p', (text) => {
    expect(parseMeasure(text)).toEqual({ amount: null, unit: null });
  });

  test('rejects a fraction with a zero bottom', () => {
    expect(parseMeasure('1/0 cup')).toEqual({ amount: null, unit: '1/0 cup' });
  });
});

describe('describeIngredient', () => {
  test('joins amount, unit and item', () => {
    expect(describeIngredient({ amount: 2, unit: 'cups', item: 'rice' })).toBe('2 cups rice');
  });

  test('leaves out a missing amount or unit', () => {
    expect(describeIngredient({ amount: null, unit: null, item: 'salt' })).toBe('salt');
    expect(describeIngredient({ amount: 3, unit: '', item: 'eggs' })).toBe('3 eggs');
  });
});
