const { ingredientsFromMeal, seedMeal } = require('../../seed');
const { createTestPool } = require('../helpers/testDb');

const MEAL = {
  strMeal: 'Dal Tadka',
  strCategory: 'Vegetarian',
  strMealThumb: 'https://www.themealdb.com/images/media/meals/dal.jpg',
  strInstructions: 'Boil the dal. Make the tadka.',
  strIngredient1: 'Toor dal',
  strMeasure1: '1 cup',
  strIngredient2: 'Ghee',
  strMeasure2: '2 tbsp',
  strIngredient3: 'Salt',
  strMeasure3: 'to taste',
  strIngredient4: '',
  strMeasure4: '',
};

describe('ingredientsFromMeal', () => {
  test('reads the numbered TheMealDB fields and skips empty ones', () => {
    expect(ingredientsFromMeal(MEAL)).toEqual([
      { item: 'Toor dal', amount: 1, unit: 'cup' },
      { item: 'Ghee', amount: 2, unit: 'tbsp' },
      { item: 'Salt', amount: null, unit: 'to taste' },
    ]);
  });

  test('returns an empty list for a meal with no ingredients', () => {
    expect(ingredientsFromMeal({ strMeal: 'Water' })).toEqual([]);
  });
});

describe('seedMeal', () => {
  let pool;

  beforeEach(() => {
    pool = createTestPool();
  });

  afterEach(async () => {
    await pool.end();
  });

  test('saves the recipe and its ingredients', async () => {
    await expect(seedMeal(pool, MEAL)).resolves.toBe(true);
    const recipes = await pool.query('SELECT name, servings, ingredients, category, image_url FROM recipes');
    const ingredients = await pool.query('SELECT item FROM ingredients ORDER BY id');
    expect(recipes.rows[0]).toEqual({
      name: 'Dal Tadka',
      servings: 4,
      ingredients: '1 cup Toor dal, 2 tbsp Ghee, to taste Salt',
      category: 'Vegetarian',
      image_url: 'https://www.themealdb.com/images/media/meals/dal.jpg',
    });
    expect(ingredients.rows.map((row) => row.item)).toEqual(['Toor dal', 'Ghee', 'Salt']);
  });

  test('skips a meal that is already saved', async () => {
    await seedMeal(pool, MEAL);
    await expect(seedMeal(pool, MEAL)).resolves.toBe(false);
    const recipes = await pool.query('SELECT id FROM recipes');
    expect(recipes.rows).toHaveLength(1);
  });

  test('rolls back and releases the connection if an ingredient fails to save', async () => {
    const statements = [];
    const client = {
      query: jest.fn(async (text) => {
        const words = text.split(' ');
        statements.push(words[0] === 'INSERT' ? `INSERT ${words[2]}` : words[0]);
        if (text.startsWith('INSERT INTO ingredients')) {
          throw new Error('disk full');
        }
        return { rows: [{ id: 1 }] };
      }),
      release: jest.fn(),
    };
    const fakePool = {
      query: jest.fn(async () => ({ rows: [] })),
      connect: jest.fn(async () => client),
    };

    await expect(seedMeal(fakePool, MEAL)).rejects.toThrow('disk full');
    expect(statements).toEqual(['BEGIN', 'INSERT recipes', 'INSERT ingredients', 'ROLLBACK']);
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});
