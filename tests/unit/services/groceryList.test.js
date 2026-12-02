const { buildGroceryList } = require('../../../src/services/groceryList');
const { ValidationError } = require('../../../src/errors');

const paneer = {
  name: 'Paneer Butter Masala',
  ingredients: [
    { item: 'Paneer', amount: 300, unit: 'g' },
    { item: 'butter', amount: 3, unit: 'tbsp' },
    { item: 'salt', amount: null, unit: 'to taste' },
  ],
};

const dal = {
  name: 'Dal Tadka',
  ingredients: [
    { item: 'toor dal', amount: 1, unit: 'cup' },
    { item: 'Butter', amount: 1.5, unit: 'TBSP' },
    { item: 'salt', amount: null, unit: 'to taste' },
  ],
};

describe('buildGroceryList', () => {
  test('adds up the same item in the same unit across recipes', () => {
    const { items } = buildGroceryList([paneer, dal]);
    const butter = items.find((entry) => entry.item === 'butter');
    expect(butter).toEqual({ item: 'butter', amount: 4.5, unit: 'tbsp', recipes: ['Paneer Butter Masala', 'Dal Tadka'] });
  });

  test('sorts items alphabetically', () => {
    const { items } = buildGroceryList([paneer, dal]);
    expect(items.map((entry) => entry.item)).toEqual(['butter', 'paneer', 'salt', 'toor dal']);
  });

  test('keeps an item with no amount as null instead of 0', () => {
    const { items } = buildGroceryList([paneer, dal]);
    expect(items.find((entry) => entry.item === 'salt').amount).toBeNull();
  });

  test('converts cups and millilitres of the same item into one line, in the larger unit', () => {
    const milkInCups = { name: 'Chai', ingredients: [{ item: 'milk', amount: 1, unit: 'cup' }] };
    const milkInMl = { name: 'Kheer', ingredients: [{ item: 'milk', amount: 500, unit: 'ml' }] };
    const { items } = buildGroceryList([milkInCups, milkInMl]);
    expect(items).toEqual([{ item: 'milk', amount: 3.11, unit: 'cup', recipes: ['Chai', 'Kheer'] }]);
  });

  test('turns 2 tbsp plus 3 tsp into 3 tbsp', () => {
    const a = { name: 'A', ingredients: [{ item: 'ghee', amount: 2, unit: 'tbsp' }] };
    const b = { name: 'B', ingredients: [{ item: 'ghee', amount: 3, unit: 'teaspoons' }] };
    expect(buildGroceryList([a, b]).items[0]).toMatchObject({ amount: 3, unit: 'tbsp' });
  });

  test('adds grams to kilograms', () => {
    const a = { name: 'A', ingredients: [{ item: 'chicken', amount: 500, unit: 'g' }] };
    const b = { name: 'B', ingredients: [{ item: 'chicken', amount: 0.7, unit: 'kg' }] };
    expect(buildGroceryList([a, b]).items[0]).toMatchObject({ amount: 1.2, unit: 'kg' });
  });

  test('treats "cups" and "cup" as the same unit', () => {
    const a = { name: 'A', ingredients: [{ item: 'rice', amount: 1, unit: 'cups' }] };
    const b = { name: 'B', ingredients: [{ item: 'rice', amount: 2, unit: 'cup' }] };
    expect(buildGroceryList([a, b]).items).toEqual([{ item: 'rice', amount: 3, unit: 'cup', recipes: ['A', 'B'] }]);
  });

  test('keeps weight and volume of the same item as separate lines', () => {
    const a = { name: 'A', ingredients: [{ item: 'flour', amount: 200, unit: 'g' }] };
    const b = { name: 'B', ingredients: [{ item: 'flour', amount: 1, unit: 'cup' }] };
    expect(buildGroceryList([a, b]).items.map((line) => line.unit)).toEqual(['cup', 'g']);
  });

  test('keeps a unit it cannot convert, like a pinch, on its own line', () => {
    const a = { name: 'A', ingredients: [{ item: 'salt', amount: 1, unit: 'pinch' }] };
    const b = { name: 'B', ingredients: [{ item: 'salt', amount: 1, unit: 'tsp' }] };
    expect(buildGroceryList([a, b]).items).toHaveLength(2);
  });

  test('adds known amounts when the same item is sometimes unmeasured', () => {
    const a = { name: 'A', ingredients: [{ item: 'oil', amount: null, unit: 'tbsp' }] };
    const b = { name: 'B', ingredients: [{ item: 'oil', amount: 2, unit: 'tbsp' }] };
    expect(buildGroceryList([a, b]).items[0].amount).toBe(2);
  });

  test('rounds totals to 2 decimal places', () => {
    const a = { name: 'A', ingredients: [{ item: 'flour', amount: 0.1, unit: 'cup' }] };
    const b = { name: 'B', ingredients: [{ item: 'flour', amount: 0.2, unit: 'cup' }] };
    expect(buildGroceryList([a, b]).items[0].amount).toBe(0.3);
  });

  test('lists a recipe once even when it is planned twice', () => {
    const { items, recipes } = buildGroceryList([dal, dal]);
    expect(recipes).toEqual(['Dal Tadka']);
    expect(items.find((entry) => entry.item === 'toor dal')).toMatchObject({ amount: 2, recipes: ['Dal Tadka'] });
  });

  test('treats a missing unit as no unit', () => {
    const a = { name: 'A', ingredients: [{ item: 'eggs', amount: 2, unit: null }] };
    const b = { name: 'B', ingredients: [{ item: 'eggs', amount: 3, unit: '' }] };
    expect(buildGroceryList([a, b]).items).toEqual([{ item: 'eggs', amount: 5, unit: null, recipes: ['A', 'B'] }]);
  });

  test('returns an empty list for recipes with no ingredients', () => {
    expect(buildGroceryList([{ name: 'Water', ingredients: [] }])).toEqual({ items: [], recipes: ['Water'] });
  });

  test.each([null, undefined, [], 'dal'])('rejects %p', (input) => {
    expect(() => buildGroceryList(input)).toThrow(ValidationError);
  });
});
