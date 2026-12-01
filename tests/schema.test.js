const { createTestPool } = require('./helpers/testDb');

describe('database schema', () => {
  let pool;

  beforeEach(() => {
    pool = createTestPool();
  });

  afterEach(async () => {
    await pool.end();
  });

  test('creates a recipe with the default of 2 servings', async () => {
    const result = await pool.query(
      'INSERT INTO recipes (name) VALUES ($1) RETURNING servings',
      ['Dal Tadka']
    );
    expect(result.rows[0].servings).toBe(2);
  });

  test('rejects two recipes with the same name', async () => {
    await pool.query('INSERT INTO recipes (name) VALUES ($1)', ['Dal Tadka']);
    await expect(
      pool.query('INSERT INTO recipes (name) VALUES ($1)', ['Dal Tadka'])
    ).rejects.toMatchObject({ code: '23505' });
  });

  test('rejects two users with the same email', async () => {
    const insertUser = 'INSERT INTO users (email, password_hash) VALUES ($1, $2)';
    await pool.query(insertUser, ['a@b.com', 'hash']);
    await expect(pool.query(insertUser, ['a@b.com', 'hash'])).rejects.toMatchObject({ code: '23505' });
  });

  test('deletes ingredients when their recipe is deleted', async () => {
    const recipe = await pool.query('INSERT INTO recipes (name) VALUES ($1) RETURNING id', ['Chai']);
    const recipeId = recipe.rows[0].id;
    await pool.query('INSERT INTO ingredients (recipe_id, item) VALUES ($1, $2)', [recipeId, 'tea']);
    await pool.query('DELETE FROM recipes WHERE id = $1', [recipeId]);
    const left = await pool.query('SELECT * FROM ingredients');
    expect(left.rows).toHaveLength(0);
  });

  test('rejects a cook with negative points', async () => {
    await pool.query('INSERT INTO recipes (name) VALUES ($1)', ['Chai']);
    await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', ['a@b.com', 'hash']);
    await expect(
      pool.query('INSERT INTO cooks (user_id, recipe_id, points) VALUES (1, 1, -5)')
    ).rejects.toThrow();
  });
});
