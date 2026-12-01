const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const ADMIN_HEADER = ['x-api-key', TEST_ENV.ADMIN_KEY];

async function seedTwoRecipes(app) {
  const addRecipe = (body) => request(app).post('/recipes').set(...ADMIN_HEADER).send(body);
  const addIngredient = (id, body) => request(app).post(`/recipes/${id}/ingredients`).set(...ADMIN_HEADER).send(body);

  await addRecipe({ name: 'Paneer Butter Masala', servings: 4 });
  await addIngredient(1, { item: 'paneer', amount: 200, unit: 'g' });
  await addIngredient(1, { item: 'butter', amount: 2, unit: 'tbsp' });

  await addRecipe({ name: 'Dal Tadka', servings: 2 });
  await addIngredient(2, { item: 'toor dal', amount: 1, unit: 'cup' });
  await addIngredient(2, { item: 'butter', amount: 1, unit: 'tbsp' });
}

describe('POST /grocery-list', () => {
  test('builds one list from two planned meals, scaled to their servings', async () => {
    const { app } = buildTestApp();
    await seedTwoRecipes(app);
    const response = await request(app)
      .post('/grocery-list')
      .send({ meals: [{ recipeId: 1, servings: 2 }, { recipeId: 2, servings: 4 }] });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      recipes: ['Paneer Butter Masala', 'Dal Tadka'],
      items: [
        { item: 'butter', amount: 3, unit: 'tbsp', recipes: ['Paneer Butter Masala', 'Dal Tadka'] },
        { item: 'paneer', amount: 100, unit: 'g', recipes: ['Paneer Butter Masala'] },
        { item: 'toor dal', amount: 2, unit: 'cup', recipes: ['Dal Tadka'] },
      ],
    });
  });

  test('returns 404 when a planned recipe does not exist', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/grocery-list').send({ meals: [{ recipeId: 9, servings: 2 }] });
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Recipe not found' });
  });

  test('returns 400 for an empty plan', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/grocery-list').send({ meals: [] });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Add at least one meal' });
  });

  test('returns 400 for bad servings in one meal', async () => {
    const { app } = buildTestApp();
    await seedTwoRecipes(app);
    const response = await request(app).post('/grocery-list').send({ meals: [{ recipeId: 1, servings: -1 }] });
    expect(response.status).toBe(400);
  });
});
