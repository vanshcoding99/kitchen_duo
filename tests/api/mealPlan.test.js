const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const NOW = new Date('2026-12-09T18:00:00Z');
const PASSWORD = 'kitchenduo1';
const ADMIN = ['x-api-key', TEST_ENV.ADMIN_KEY];

async function signUp(app, email, inviteCode) {
  const created = await request(app).post('/register').send({ email, password: PASSWORD, inviteCode });
  const login = await request(app).post('/login').send({ email, password: PASSWORD });
  return { auth: ['Authorization', `Bearer ${login.body.token}`], inviteCode: created.body.household.inviteCode };
}

async function setUp() {
  const { app } = buildTestApp({ clock: () => NOW });
  const dal = await request(app).post('/recipes').set(...ADMIN).send({ name: 'Dal', servings: 2 });
  await request(app).post(`/recipes/${dal.body.id}/ingredients`).set(...ADMIN).send({ item: 'toor dal', amount: 1, unit: 'cup' });
  const rice = await request(app).post('/recipes').set(...ADMIN).send({ name: 'Rice', servings: 2 });
  await request(app).post(`/recipes/${rice.body.id}/ingredients`).set(...ADMIN).send({ item: 'rice', amount: 200, unit: 'g' });
  const vansh = await signUp(app, 'vansh@example.com');
  return { app, vansh, dalId: dal.body.id, riceId: rice.body.id };
}

function plan(app, auth, date, body) {
  return request(app).put(`/me/plan/${date}`).set(...auth).send(body);
}

describe('GET /me/plan', () => {
  test('shows an empty Monday to Sunday week for today when nothing is planned', async () => {
    const { app, vansh } = await setUp();
    const response = await request(app).get('/me/plan').set(...vansh.auth);
    expect(response.status).toBe(200);
    expect(response.body.weekStarts).toBe('2026-12-07');
    expect(response.body.days).toHaveLength(7);
    expect(response.body.days[0]).toEqual({ date: '2026-12-07', weekday: 'Monday', meal: null });
    expect(response.body.days[6].weekday).toBe('Sunday');
  });

  test('?week= shows the week that contains that date', async () => {
    const { app, vansh } = await setUp();
    const response = await request(app).get('/me/plan?week=2026-12-31').set(...vansh.auth);
    expect(response.body.weekStarts).toBe('2026-12-28');
  });

  test('returns 400 for a bad date and 401 without a login', async () => {
    const { app, vansh } = await setUp();
    expect((await request(app).get('/me/plan?week=2026-02-30').set(...vansh.auth)).status).toBe(400);
    expect((await request(app).get('/me/plan')).status).toBe(401);
  });
});

describe('PUT /me/plan/:date', () => {
  test('adds a dinner that then shows in the week', async () => {
    const { app, vansh, dalId } = await setUp();
    const response = await plan(app, vansh.auth, '2026-12-08', { recipeId: dalId, servings: 4 });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ date: '2026-12-08', meal: { recipeId: dalId, name: 'Dal', servings: 4 }, replaced: false });

    const week = await request(app).get('/me/plan').set(...vansh.auth);
    expect(week.body.days[1].meal).toEqual({ recipeId: dalId, name: 'Dal', servings: 4 });
  });

  test('asks for confirmation before replacing a planned dinner', async () => {
    const { app, vansh, dalId, riceId } = await setUp();
    await plan(app, vansh.auth, '2026-12-08', { recipeId: dalId, servings: 4 });

    const unconfirmed = await plan(app, vansh.auth, '2026-12-08', { recipeId: riceId, servings: 2 });
    expect(unconfirmed.status).toBe(409);
    expect(unconfirmed.body.error).toMatch(/already planned/i);

    const confirmed = await plan(app, vansh.auth, '2026-12-08', { recipeId: riceId, servings: 2, replace: true });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.replaced).toBe(true);
    const week = await request(app).get('/me/plan').set(...vansh.auth);
    expect(week.body.days[1].meal.name).toBe('Rice');
  });

  test('everyone in the same kitchen shares one plan', async () => {
    const { app, vansh, dalId } = await setUp();
    const rachel = await signUp(app, 'rachel@example.com', vansh.inviteCode);
    await plan(app, rachel.auth, '2026-12-10', { recipeId: dalId, servings: 2 });
    const week = await request(app).get('/me/plan').set(...vansh.auth);
    expect(week.body.days[3].meal.name).toBe('Dal');
  });

  test('another kitchen does not see the plan', async () => {
    const { app, vansh, dalId } = await setUp();
    const stranger = await signUp(app, 'stranger@example.com');
    await plan(app, vansh.auth, '2026-12-10', { recipeId: dalId, servings: 2 });
    const week = await request(app).get('/me/plan').set(...stranger.auth);
    expect(week.body.days.every((day) => day.meal === null)).toBe(true);
  });

  test.each([
    ['a bad date', '2026-12-32', { recipeId: 1, servings: 2 }, 400],
    ['zero servings', '2026-12-08', { recipeId: 1, servings: 0 }, 400],
    ['replace that is not true or false', '2026-12-08', { recipeId: 1, servings: 2, replace: 'yes' }, 400],
    ['a recipe that does not exist', '2026-12-08', { recipeId: 999, servings: 2 }, 404],
  ])('rejects %s', async (_label, date, body, status) => {
    const { app, vansh } = await setUp();
    expect((await plan(app, vansh.auth, date, body)).status).toBe(status);
  });
});

describe('DELETE /me/plan/:date', () => {
  test('clears a planned dinner', async () => {
    const { app, vansh, dalId } = await setUp();
    await plan(app, vansh.auth, '2026-12-08', { recipeId: dalId, servings: 4 });
    expect((await request(app).delete('/me/plan/2026-12-08').set(...vansh.auth)).status).toBe(204);
    const week = await request(app).get('/me/plan').set(...vansh.auth);
    expect(week.body.days[1].meal).toBeNull();
  });

  test('returns 404 when nothing is planned that day', async () => {
    const { app, vansh } = await setUp();
    expect((await request(app).delete('/me/plan/2026-12-08').set(...vansh.auth)).status).toBe(404);
  });
});

describe('GET /me/plan/grocery-list', () => {
  test('is empty for an empty week', async () => {
    const { app, vansh } = await setUp();
    const response = await request(app).get('/me/plan/grocery-list').set(...vansh.auth);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ items: [], recipes: [] });
  });

  test('is built from the saved week, scaled, and follows changes to the plan', async () => {
    const { app, vansh, dalId, riceId } = await setUp();
    await plan(app, vansh.auth, '2026-12-07', { recipeId: dalId, servings: 4 });
    await plan(app, vansh.auth, '2026-12-08', { recipeId: riceId, servings: 2 });

    const before = await request(app).get('/me/plan/grocery-list').set(...vansh.auth);
    expect(before.body.recipes).toEqual(['Dal', 'Rice']);
    expect(before.body.items).toEqual([
      { item: 'rice', amount: 200, unit: 'g', recipes: ['Rice'] },
      { item: 'toor dal', amount: 2, unit: 'cup', recipes: ['Dal'] },
    ]);

    await request(app).delete('/me/plan/2026-12-08').set(...vansh.auth);
    const after = await request(app).get('/me/plan/grocery-list').set(...vansh.auth);
    expect(after.body.recipes).toEqual(['Dal']);
  });

  test('only uses the week asked for', async () => {
    const { app, vansh, dalId } = await setUp();
    await plan(app, vansh.auth, '2026-12-15', { recipeId: dalId, servings: 2 });
    const thisWeek = await request(app).get('/me/plan/grocery-list').set(...vansh.auth);
    const nextWeek = await request(app).get('/me/plan/grocery-list?week=2026-12-15').set(...vansh.auth);
    expect(thisWeek.body.items).toEqual([]);
    expect(nextWeek.body.recipes).toEqual(['Dal']);
  });
});
