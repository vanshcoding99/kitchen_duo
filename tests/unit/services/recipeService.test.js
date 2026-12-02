const { createRecipeService } = require('../../../src/services/recipeService');
const { TtlCache } = require('../../../src/services/cache');
const { LIMITS } = require('../../../src/config');
const { NotFoundError, ValidationError } = require('../../../src/errors');

function fakeRepository() {
  const recipes = [{ id: 1, name: 'Paneer Butter Masala', servings: 4, ingredients: null, instructions: 'Cook.' }];
  const ingredients = [
    { recipe_id: 1, item: 'paneer', amount: '200', unit: 'g' },
    { recipe_id: 1, item: 'salt', amount: null, unit: 'to taste' },
  ];
  return {
    findAll: jest.fn(async () => recipes),
    findById: jest.fn(async (id) => recipes.find((recipe) => recipe.id === id) || null),
    findIngredients: jest.fn(async (id) => ingredients.filter((row) => row.recipe_id === id)),
    create: jest.fn(async (input) => ({ id: 2, ...input })),
    addIngredient: jest.fn(async (recipeId, input) => ({ id: 9, recipe_id: recipeId, ...input })),
  };
}

function buildService(repository = fakeRepository()) {
  const cache = new TtlCache({ ttlMs: 60000 });
  return { service: createRecipeService({ recipeRepository: repository, cache, limits: LIMITS }), repository, cache };
}

describe('listRecipes', () => {
  test('reads the database on the first call and the cache on the second', async () => {
    const { service, repository } = buildService();
    const first = await service.listRecipes();
    const second = await service.listRecipes();
    expect(first.fromCache).toBe(false);
    expect(second.fromCache).toBe(true);
    expect(second.recipes).toEqual(first.recipes);
    expect(repository.findAll).toHaveBeenCalledTimes(1);
  });
});

describe('addRecipe', () => {
  test('saves a validated recipe and clears the cached list', async () => {
    const { service, repository } = buildService();
    await service.listRecipes();
    const saved = await service.addRecipe({ name: ' Chai ' });
    expect(repository.create).toHaveBeenCalledWith({
      name: 'Chai',
      servings: LIMITS.defaultServings,
      ingredients: null,
      instructions: null,
      category: null,
      imageUrl: null,
    });
    expect(saved.id).toBe(2);
    const afterAdd = await service.listRecipes();
    expect(afterAdd.fromCache).toBe(false);
  });

  test('does not touch the database when the input is invalid', async () => {
    const { service, repository } = buildService();
    await expect(service.addRecipe({ name: '' })).rejects.toThrow(ValidationError);
    expect(repository.create).not.toHaveBeenCalled();
  });
});

describe('getScaledRecipe', () => {
  test('scales the ingredients to the servings asked for', async () => {
    const { service } = buildService();
    const result = await service.getScaledRecipe('1', '6');
    expect(result).toEqual({
      name: 'Paneer Butter Masala',
      original_servings: 4,
      servings: 6,
      ingredients: [
        { item: 'paneer', amount: 300, unit: 'g' },
        { item: 'salt', amount: null, unit: 'to taste' },
      ],
      instructions: 'Cook.',
    });
  });

  test('throws NotFoundError for a recipe that does not exist', async () => {
    const { service } = buildService();
    await expect(service.getScaledRecipe('99', '2')).rejects.toThrow(NotFoundError);
  });

  test('rejects bad input before reading the database', async () => {
    const { service, repository } = buildService();
    await expect(service.getScaledRecipe('abc', '2')).rejects.toThrow(ValidationError);
    await expect(service.getScaledRecipe('1', '0')).rejects.toThrow(ValidationError);
    expect(repository.findById).not.toHaveBeenCalled();
  });
});

describe('addIngredient', () => {
  test('adds a validated ingredient to an existing recipe', async () => {
    const { service, repository } = buildService();
    const saved = await service.addIngredient('1', { item: ' ghee ', amount: '2', unit: 'tbsp' });
    expect(repository.addIngredient).toHaveBeenCalledWith(1, { item: 'ghee', amount: 2, unit: 'tbsp' });
    expect(saved.recipe_id).toBe(1);
  });

  test('throws NotFoundError when the recipe does not exist', async () => {
    const { service, repository } = buildService();
    await expect(service.addIngredient('99', { item: 'ghee' })).rejects.toThrow(NotFoundError);
    expect(repository.addIngredient).not.toHaveBeenCalled();
  });
});
