const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const NOW = new Date('2026-12-09T18:00:00Z');
const ADMIN = ['x-api-key', TEST_ENV.ADMIN_KEY];

async function setUp() {
  const { app } = buildTestApp({ clock: () => NOW });
  await request(app).post('/recipes').set(...ADMIN).send({ name: 'Dal' });
  await request(app).post('/recipes').set(...ADMIN).send({ name: 'Rice' });
  const account = { email: 'vansh@example.com', password: 'kitchenduo1' };
  await request(app).post('/register').send(account);
  const login = await request(app).post('/login').send(account);
  return { app, auth: ['Authorization', `Bearer ${login.body.token}`] };
}

describe('GET /me/summary', () => {
  test('shows a clean empty state for a new account', async () => {
    const { app, auth } = await setUp();
    const response = await request(app).get('/me/summary').set(...auth);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      today: '2026-12-09',
      weekStarts: '2026-12-07',
      kitchen: { name: "vansh's kitchen", members: 1 },
      plannedDinners: 0,
      cooksThisWeek: 0,
      pointsThisWeek: 0,
      streak: { current: 0, longest: 0 },
      challenge: { progress: 0, completed: false },
    });
    expect(response.body.days).toHaveLength(7);
    expect(response.body.days.every((day) => day.meal === null)).toBe(true);
  });

  test('adds up the week\'s plan, cooks and points', async () => {
    const { app, auth } = await setUp();
    await request(app).put('/me/plan/2026-12-08').set(...auth).send({ recipeId: 1, servings: 2 });
    await request(app).put('/me/plan/2026-12-10').set(...auth).send({ recipeId: 2, servings: 2 });
    const first = await request(app).post('/cooks').set(...auth).send({ recipeId: 1 });
    const second = await request(app).post('/cooks').set(...auth).send({ recipeId: 2 });

    const response = await request(app).get('/me/summary').set(...auth);
    expect(response.body).toMatchObject({
      plannedDinners: 2,
      cooksThisWeek: 2,
      pointsThisWeek: first.body.pointsEarned + second.body.pointsEarned,
      streak: { current: 1, longest: 1 },
    });
    expect(response.body.days[3].meal.name).toBe('Rice');
  });

  test('?week= looks at another week and leaves this week\'s cooks out', async () => {
    const { app, auth } = await setUp();
    await request(app).post('/cooks').set(...auth).send({ recipeId: 1 });
    const response = await request(app).get('/me/summary?week=2026-11-30').set(...auth);
    expect(response.body).toMatchObject({ weekStarts: '2026-11-30', cooksThisWeek: 0, pointsThisWeek: 0 });
  });

  test('returns 400 for a bad week and 401 without a login', async () => {
    const { app, auth } = await setUp();
    expect((await request(app).get('/me/summary?week=soon').set(...auth)).status).toBe(400);
    expect((await request(app).get('/me/summary')).status).toBe(401);
  });
});
