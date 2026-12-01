const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const ACCOUNT = { email: 'cook@example.com', password: 'kitchenduo1' };
const PHOTO = 'https://example.com/paneer.jpg';

async function setUp() {
  const { app } = buildTestApp();
  await request(app).post('/recipes').set('x-api-key', TEST_ENV.ADMIN_KEY).send({ name: 'Paneer Butter Masala' });
  await request(app).post('/register').send(ACCOUNT);
  const login = await request(app).post('/login').send(ACCOUNT);
  return { app, auth: ['Authorization', `Bearer ${login.body.token}`] };
}

describe('POST /cooks', () => {
  test('a first cook with a photo earns base, photo and new dish points', async () => {
    const { app, auth } = await setUp();
    const response = await request(app).post('/cooks').set(...auth).send({ recipeId: 1, photoUrl: PHOTO });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      pointsEarned: 20,
      totalPoints: 20,
      level: { name: 'Beginner', nextLevel: 'Home Cook', pointsToNext: 30 },
    });
    expect(response.body.cook).toMatchObject({ recipe_id: 1, photo_url: PHOTO, points: 20 });
  });

  test('cooking the same dish again without a photo earns only base points', async () => {
    const { app, auth } = await setUp();
    await request(app).post('/cooks').set(...auth).send({ recipeId: 1, photoUrl: PHOTO });
    const response = await request(app).post('/cooks').set(...auth).send({ recipeId: 1 });
    expect(response.body.pointsEarned).toBe(10);
    expect(response.body.totalPoints).toBe(30);
  });

  test('returns 401 when not logged in', async () => {
    const { app } = await setUp();
    const response = await request(app).post('/cooks').send({ recipeId: 1 });
    expect(response.status).toBe(401);
  });

  test('returns 404 for a recipe that does not exist', async () => {
    const { app, auth } = await setUp();
    const response = await request(app).post('/cooks').set(...auth).send({ recipeId: 99 });
    expect(response.status).toBe(404);
  });

  test('returns 400 for a photo link that is not a web address', async () => {
    const { app, auth } = await setUp();
    const response = await request(app).post('/cooks').set(...auth).send({ recipeId: 1, photoUrl: 'my photo' });
    expect(response.status).toBe(400);
  });
});

describe('GET /me/points', () => {
  test('starts at 0 points', async () => {
    const { app, auth } = await setUp();
    const response = await request(app).get('/me/points').set(...auth);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      totalPoints: 0,
      cooks: 0,
      level: { name: 'Beginner', nextLevel: 'Home Cook', pointsToNext: 50 },
    });
  });

  test('adds up points from every cook', async () => {
    const { app, auth } = await setUp();
    await request(app).post('/cooks').set(...auth).send({ recipeId: 1, photoUrl: PHOTO });
    await request(app).post('/cooks').set(...auth).send({ recipeId: 1 });
    const response = await request(app).get('/me/points').set(...auth);
    expect(response.body).toMatchObject({ totalPoints: 30, cooks: 2 });
  });

  test('returns 401 when not logged in', async () => {
    const { app } = await setUp();
    const response = await request(app).get('/me/points');
    expect(response.status).toBe(401);
  });
});
