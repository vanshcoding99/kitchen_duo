const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const ADMIN = ['x-api-key', TEST_ENV.ADMIN_KEY];

describe('GET /admin/stats', () => {
  test('returns 401 without the admin key', async () => {
    const { app } = buildTestApp();
    expect((await request(app).get('/admin/stats')).status).toBe(401);
  });

  test('returns 401 with the wrong key', async () => {
    const { app } = buildTestApp();
    expect((await request(app).get('/admin/stats').set('x-api-key', 'wrong')).status).toBe(401);
  });

  test('returns zero counts on an empty database', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/admin/stats').set(...ADMIN);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ recipes: 0, ingredients: 0, users: 0, cooks: 0, checklists: 0 });
  });

  test('counts what has been added', async () => {
    const { app } = buildTestApp();
    const recipe = await request(app).post('/recipes').set(...ADMIN).send({ name: 'Dal' });
    await request(app).post(`/recipes/${recipe.body.id}/ingredients`).set(...ADMIN).send({ item: 'dal', amount: 1 });
    await request(app).post(`/recipes/${recipe.body.id}/ingredients`).set(...ADMIN).send({ item: 'ghee', amount: 1 });
    const account = { email: 'cook@example.com', password: 'kitchenduo1' };
    await request(app).post('/register').send(account);
    const login = await request(app).post('/login').send(account);
    await request(app)
      .post('/cooks')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ recipeId: recipe.body.id });

    const response = await request(app).get('/admin/stats').set(...ADMIN);
    expect(response.body).toEqual({ recipes: 1, ingredients: 2, users: 1, cooks: 1, checklists: 0 });
  });
});

describe('web pages', () => {
  test.each([
    ['/admin.html', 'Admin'],
    ['/cook.html', 'Cooking mode'],
    ['/community.html', 'Community'],
    ['/checklist.html', 'Shopping checklist'],
    ['/login.html', 'Log in or sign up'],
    ['/dashboard.html', 'Weekly challenge'],
    ['/plan.html', 'Dinners this week'],
    ['/index.html', 'What are we cooking?'],
  ])('%s is served and has its heading', async (url, heading) => {
    const { app } = buildTestApp();
    const response = await request(app).get(url);
    expect(response.status).toBe(200);
    expect(response.text).toContain(heading);
  });
});
