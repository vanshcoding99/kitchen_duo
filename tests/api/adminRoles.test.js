const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const PASSWORD = 'kitchenduo1';

async function setUp() {
  const { app } = buildTestApp({ env: { ADMIN_EMAILS: 'Boss@Example.com, other@example.com' } });
  const tokens = {};
  for (const email of ['boss@example.com', 'cook@example.com']) {
    await request(app).post('/register').send({ email, password: PASSWORD });
    const login = await request(app).post('/login').send({ email, password: PASSWORD });
    tokens[email] = ['Authorization', `Bearer ${login.body.token}`];
  }
  return { app, admin: tokens['boss@example.com'], cook: tokens['cook@example.com'] };
}

describe('admin role', () => {
  test('a logged-in admin can use admin routes', async () => {
    const { app, admin } = await setUp();
    expect((await request(app).get('/admin/stats').set(...admin)).status).toBe(200);
    expect((await request(app).post('/recipes').set(...admin).send({ name: 'Chai' })).status).toBe(201);
  });

  test('a logged-in cook who is not an admin gets 403', async () => {
    const { app, cook } = await setUp();
    const stats = await request(app).get('/admin/stats').set(...cook);
    expect(stats.status).toBe(403);
    expect(stats.body.error).toMatch(/admin/i);
    expect((await request(app).post('/recipes').set(...cook).send({ name: 'Chai' })).status).toBe(403);
  });

  test('no login and no key gets 401, and the admin key still works for scripts', async () => {
    const { app } = await setUp();
    expect((await request(app).get('/admin/stats')).status).toBe(401);
    expect((await request(app).get('/admin/stats').set('x-api-key', TEST_ENV.ADMIN_KEY)).status).toBe(200);
  });

  test('a wrong admin key is refused even with an admin login', async () => {
    const { app, admin } = await setUp();
    const response = await request(app).get('/admin/stats').set(...admin).set('x-api-key', 'wrong');
    expect(response.status).toBe(401);
  });

  test('GET /me says whether the user is an admin', async () => {
    const { app, admin, cook } = await setUp();
    expect((await request(app).get('/me').set(...admin)).body.isAdmin).toBe(true);
    expect((await request(app).get('/me').set(...cook)).body.isAdmin).toBe(false);
  });
});
