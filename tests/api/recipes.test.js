const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const ADMIN_HEADER = ['x-api-key', TEST_ENV.ADMIN_KEY];

async function addRecipe(app, body) {
  return request(app).post('/recipes').set(...ADMIN_HEADER).send(body);
}

describe('GET /recipes', () => {
  test('returns an empty list from a new database, then serves it from the cache', async () => {
    const { app } = buildTestApp();
    const first = await request(app).get('/recipes');
    const second = await request(app).get('/recipes');
    expect(first.status).toBe(200);
    expect(first.body).toEqual([]);
    expect(first.headers['x-cache']).toBe('MISS');
    expect(second.headers['x-cache']).toBe('HIT');
  });

  test('adding a recipe clears the cache so the new recipe shows up', async () => {
    const { app } = buildTestApp();
    await request(app).get('/recipes');
    await addRecipe(app, { name: 'Chai' });
    const response = await request(app).get('/recipes');
    expect(response.headers['x-cache']).toBe('MISS');
    expect(response.body.map((recipe) => recipe.name)).toEqual(['Chai']);
  });
});

describe('POST /recipes', () => {
  test('creates a recipe with the admin key', async () => {
    const { app } = buildTestApp();
    const response = await addRecipe(app, { name: 'Dal Tadka', servings: 4, instructions: 'Boil dal.' });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ id: 1, name: 'Dal Tadka', servings: 4, instructions: 'Boil dal.' });
  });

  test('returns 401 without the admin key', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/recipes').send({ name: 'Chai' });
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Log in as an admin or send the admin key' });
  });

  test('returns 401 with a wrong admin key of the same length', async () => {
    const { app } = buildTestApp();
    const wrongKey = 'x'.repeat(TEST_ENV.ADMIN_KEY.length);
    const response = await request(app).post('/recipes').set('x-api-key', wrongKey).send({ name: 'Chai' });
    expect(response.status).toBe(401);
  });

  test('returns 400 for a missing name', async () => {
    const { app } = buildTestApp();
    const response = await addRecipe(app, { servings: 2 });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Recipe name is required' });
  });

  test('returns 409 for a name that already exists', async () => {
    const { app } = buildTestApp();
    await addRecipe(app, { name: 'Chai' });
    const response = await addRecipe(app, { name: 'Chai' });
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'A recipe with that name already exists' });
  });
});

describe('recipe ingredients and scaling', () => {
  async function seedPaneer(app) {
    await addRecipe(app, { name: 'Paneer Butter Masala', servings: 4 });
    const add = (body) => request(app).post('/recipes/1/ingredients').set(...ADMIN_HEADER).send(body);
    await add({ item: 'paneer', amount: 200, unit: 'g' });
    await add({ item: 'butter', amount: 2, unit: 'tbsp' });
    await add({ item: 'salt', unit: 'to taste' });
  }

  test('POST /recipes/:id/ingredients adds an ingredient', async () => {
    const { app } = buildTestApp();
    await addRecipe(app, { name: 'Chai', servings: 2 });
    const response = await request(app)
      .post('/recipes/1/ingredients')
      .set(...ADMIN_HEADER)
      .send({ item: 'tea leaves', amount: 2, unit: 'tsp' });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ recipe_id: 1, item: 'tea leaves', unit: 'tsp' });
    expect(Number(response.body.amount)).toBe(2);
  });

  test('POST /recipes/:id/ingredients returns 404 for a missing recipe', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/recipes/5/ingredients').set(...ADMIN_HEADER).send({ item: 'salt' });
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Recipe not found' });
  });

  test('POST /recipes/:id/ingredients returns 400 for a bad amount', async () => {
    const { app } = buildTestApp();
    await addRecipe(app, { name: 'Chai' });
    const response = await request(app)
      .post('/recipes/1/ingredients')
      .set(...ADMIN_HEADER)
      .send({ item: 'milk', amount: 'a splash' });
    expect(response.status).toBe(400);
  });

  test('POST /recipes/:id/ingredients returns 401 without the admin key', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/recipes/1/ingredients').send({ item: 'salt' });
    expect(response.status).toBe(401);
  });

  test('GET /recipes/:id/scaled scales 4 servings up to 6', async () => {
    const { app } = buildTestApp();
    await seedPaneer(app);
    const response = await request(app).get('/recipes/1/scaled?servings=6');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      name: 'Paneer Butter Masala',
      original_servings: 4,
      servings: 6,
      ingredients: [
        { item: 'paneer', amount: 300, unit: 'g' },
        { item: 'butter', amount: 3, unit: 'tbsp' },
        { item: 'salt', amount: null, unit: 'to taste' },
      ],
      instructions: null,
    });
  });

  test('GET /recipes/:id/scaled returns 404 for a missing recipe', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/recipes/42/scaled?servings=2');
    expect(response.status).toBe(404);
  });

  test.each(['0', '-2', 'two', '101'])('GET /recipes/:id/scaled returns 400 for servings=%s', async (servings) => {
    const { app } = buildTestApp();
    await seedPaneer(app);
    const response = await request(app).get(`/recipes/1/scaled?servings=${servings}`);
    expect(response.status).toBe(400);
  });

  test('GET /recipes/:id/scaled returns 400 when servings is missing', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/recipes/1/scaled');
    expect(response.status).toBe(400);
  });
});
