const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

async function setUp() {
  const { app } = buildTestApp();
  const admin = ['x-api-key', TEST_ENV.ADMIN_KEY];
  const recipe = await request(app)
    .post('/recipes')
    .set(...admin)
    .send({ name: 'Dal Tadka', servings: 4, instructions: 'Boil the dal.\nAdd the tadka.' });
  await request(app)
    .post(`/recipes/${recipe.body.id}/ingredients`)
    .set(...admin)
    .send({ item: 'toor dal', amount: 1, unit: 'cup' });
  return { app, id: recipe.body.id, admin };
}

describe('GET /recipes/:id/cook', () => {
  test('returns numbered steps and the ingredients', async () => {
    const { app, id } = await setUp();
    const response = await request(app).get(`/recipes/${id}/cook`);
    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Dal Tadka');
    expect(response.body.steps).toEqual([
      { number: 1, text: 'Boil the dal.' },
      { number: 2, text: 'Add the tadka.' },
    ]);
    expect(response.body.ingredients).toHaveLength(1);
  });

  test('uses the recipe\'s own servings when none are given', async () => {
    const { app, id } = await setUp();
    const response = await request(app).get(`/recipes/${id}/cook`);
    expect(response.body.servings).toBe(4);
    expect(response.body.ingredients[0].amount).toBe(1);
  });

  test('scales the ingredients for other servings', async () => {
    const { app, id } = await setUp();
    const response = await request(app).get(`/recipes/${id}/cook?servings=8`);
    expect(response.body.servings).toBe(8);
    expect(response.body.ingredients[0].amount).toBe(2);
  });

  test('returns an empty step list for a recipe without instructions', async () => {
    const { app, admin } = await setUp();
    const bare = await request(app)
      .post('/recipes')
      .set(...admin)
      .send({ name: 'Plain rice' });
    const response = await request(app).get(`/recipes/${bare.body.id}/cook`);
    expect(response.status).toBe(200);
    expect(response.body.steps).toEqual([]);
  });

  test('returns 400 for invalid servings', async () => {
    const { app, id } = await setUp();
    expect((await request(app).get(`/recipes/${id}/cook?servings=0`)).status).toBe(400);
  });

  test('returns 404 for a recipe that does not exist', async () => {
    const { app } = await setUp();
    expect((await request(app).get('/recipes/999/cook')).status).toBe(404);
  });
});
