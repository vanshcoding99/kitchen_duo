const { filterRecipes, listCategories, parseRecipeQuery } = require('../../../src/services/recipeFilter');
const { LIMITS } = require('../../../src/config');
const { ValidationError } = require('../../../src/errors');

const RECIPES = [
  { id: 1, name: 'Dal Tadka', category: 'Vegetarian', ingredients: '1 cup toor dal, 2 tbsp ghee' },
  { id: 2, name: 'Butter Chicken', category: 'Chicken', ingredients: '500 g chicken, 50 g butter' },
  { id: 3, name: 'Paneer Tikka', category: 'vegetarian', ingredients: '400 g paneer, 1 cup yogurt' },
  { id: 4, name: 'Plain Rice', category: null, ingredients: null },
];

describe('parseRecipeQuery', () => {
  test('trims the search and category', () => {
    expect(parseRecipeQuery({ search: '  dal ', category: ' Vegetarian ' }, LIMITS)).toEqual({
      search: 'dal',
      category: 'Vegetarian',
    });
  });

  test('treats missing or blank values as no filter', () => {
    expect(parseRecipeQuery({}, LIMITS)).toEqual({ search: null, category: null });
    expect(parseRecipeQuery({ search: '   ' }, LIMITS)).toEqual({ search: null, category: null });
  });

  test('accepts a search at the length limit and rejects one past it', () => {
    const atLimit = 'a'.repeat(LIMITS.maxSearchLength);
    expect(parseRecipeQuery({ search: atLimit }, LIMITS).search).toBe(atLimit);
    const tooLong = 'a'.repeat(LIMITS.maxSearchLength + 1);
    expect(() => parseRecipeQuery({ search: tooLong }, LIMITS)).toThrow(ValidationError);
  });

  test('rejects a search given twice, which Express turns into a list', () => {
    expect(() => parseRecipeQuery({ search: ['a', 'b'] }, LIMITS)).toThrow(ValidationError);
  });
});

describe('filterRecipes', () => {
  test('returns every recipe when there is no filter', () => {
    expect(filterRecipes(RECIPES, { search: null, category: null })).toHaveLength(4);
  });

  test('matches the name, ignoring case', () => {
    const found = filterRecipes(RECIPES, { search: 'DAL', category: null });
    expect(found.map((recipe) => recipe.id)).toEqual([1]);
  });

  test('matches an ingredient, so "paneer" finds Paneer Tikka and "cup" finds two dishes', () => {
    expect(filterRecipes(RECIPES, { search: 'yogurt', category: null }).map((recipe) => recipe.id)).toEqual([3]);
    expect(filterRecipes(RECIPES, { search: 'cup', category: null }).map((recipe) => recipe.id)).toEqual([1, 3]);
  });

  test('filters by category, ignoring case', () => {
    const found = filterRecipes(RECIPES, { search: null, category: 'VEGETARIAN' });
    expect(found.map((recipe) => recipe.id)).toEqual([1, 3]);
  });

  test('combines search and category', () => {
    const found = filterRecipes(RECIPES, { search: 'tikka', category: 'vegetarian' });
    expect(found.map((recipe) => recipe.id)).toEqual([3]);
  });

  test('returns an empty list when nothing matches', () => {
    expect(filterRecipes(RECIPES, { search: 'sushi', category: null })).toEqual([]);
  });

  test('does not change the list it was given', () => {
    const copy = [...RECIPES];
    filterRecipes(RECIPES, { search: 'dal', category: null });
    expect(RECIPES).toEqual(copy);
  });
});

describe('listCategories', () => {
  test('lists each category once, sorted, skipping recipes without one', () => {
    expect(listCategories(RECIPES)).toEqual(['Chicken', 'Vegetarian']);
  });

  test('returns an empty list for no recipes', () => {
    expect(listCategories([])).toEqual([]);
  });
});
