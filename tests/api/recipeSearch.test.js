const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const ADMIN = ['x-api-key', TEST_ENV.ADMIN_KEY];

async function setUp() {
  const { app } = buildTestApp();
  const dal = await request(app)
    .post('/recipes')
    .set(...ADMIN)
    .send({
      name: 'Dal Tadka',
      servings: 4,
      category: 'Vegetarian',
      imageUrl: 'https://www.themealdb.com/images/media/meals/dal.jpg',
      ingredients: '1 cup toor dal, 2 tbsp ghee',
      instructions: 'Boil the dal.',
    });
  await request(app)
    .post(`/recipes/${dal.body.id}/ingredients`)
    .set(...ADMIN)
    .send({ item: 'toor dal', amount: 1, unit: 'cup' });
  await request(app)
    .post('/recipes')
    .set(...ADMIN)
    .send({ name: 'Butter Chicken', category: 'Chicken', ingredients: '500 g chicken' });
  return { app, dalId: dal.body.id };
}

describe('GET /recipes with filters', () => {
  test('?search= matches names and ingredients', async () => {
    const { app } = await setUp();
    const byName = await request(app).get('/recipes?search=butter');
    const byIngredient = await request(app).get('/recipes?search=ghee');
    expect(byName.body.map((recipe) => recipe.name)).toEqual(['Butter Chicken']);
    expect(byIngredient.body.map((recipe) => recipe.name)).toEqual(['Dal Tadka']);
  });

  test('?category= filters by category', async () => {
    const { app } = await setUp();
    const response = await request(app).get('/recipes?category=vegetarian');
    expect(response.body.map((recipe) => recipe.name)).toEqual(['Dal Tadka']);
  });

  test('returns an empty list, not an error, when nothing matches', async () => {
    const { app } = await setUp();
    const response = await request(app).get('/recipes?search=sushi');
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  test('returns 400 for a search that is too long', async () => {
    const { app } = await setUp();
    const response = await request(app).get(`/recipes?search=${'a'.repeat(200)}`);
    expect(response.status).toBe(400);
  });
});

describe('GET /recipes/categories', () => {
  test('lists the categories in use', async () => {
    const { app } = await setUp();
    const response = await request(app).get('/recipes/categories');
    expect(response.status).toBe(200);
    expect(response.body).toEqual(['Chicken', 'Vegetarian']);
  });
});

describe('GET /recipes/:id', () => {
  test('returns the recipe with its category, photo and ingredients', async () => {
    const { app, dalId } = await setUp();
    const response = await request(app).get(`/recipes/${dalId}`);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: dalId,
      name: 'Dal Tadka',
      servings: 4,
      category: 'Vegetarian',
      image_url: 'https://www.themealdb.com/images/media/meals/dal.jpg',
      instructions: 'Boil the dal.',
    });
    expect(response.body.ingredients).toHaveLength(1);
    expect(response.body.ingredients[0]).toMatchObject({ item: 'toor dal', unit: 'cup' });
    // Postgres returns NUMERIC as text and the in-memory test database as a number.
    expect(Number(response.body.ingredients[0].amount)).toBe(1);
  });

  test('returns 404 for a recipe that does not exist', async () => {
    const { app } = await setUp();
    expect((await request(app).get('/recipes/999')).status).toBe(404);
  });

  test('returns 400 for an id that is not a number', async () => {
    const { app } = await setUp();
    expect((await request(app).get('/recipes/abc')).status).toBe(400);
  });
});

describe('POST /recipes with a photo', () => {
  test('rejects a photo link that is not a web address', async () => {
    const { app } = await setUp();
    const response = await request(app)
      .post('/recipes')
      .set(...ADMIN)
      .send({ name: 'Bad Photo', imageUrl: 'javascript:alert(1)' });
    expect(response.status).toBe(400);
  });
});
