const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');

const NOW = new Date('2026-12-09T12:00:00Z');

async function signUp(app, email) {
  const account = { email, password: 'kitchenduo1' };
  await request(app).post('/register').send(account);
  const login = await request(app).post('/login').send(account);
  return ['Authorization', `Bearer ${login.body.token}`];
}

async function setUp() {
  const { app, db } = buildTestApp({ clock: () => NOW });
  for (const name of ['Dal', 'Rice', 'Pasta']) {
    await request(app).post('/recipes').set('x-api-key', TEST_ENV.ADMIN_KEY).send({ name });
  }
  return { app, db };
}

async function cookAt(db, userId, recipeId, isoTime, points = 10) {
  await db.query('INSERT INTO cooks (user_id, recipe_id, points, cooked_at) VALUES ($1, $2, $3, $4)', [
    userId,
    recipeId,
    points,
    isoTime,
  ]);
}

describe('GET /leaderboard', () => {
  test('is empty when nobody has cooked', async () => {
    const { app } = await setUp();
    const response = await request(app).get('/leaderboard');
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  test('ranks cooks by points and hides full emails', async () => {
    const { app, db } = await setUp();
    await signUp(app, 'vansh@example.com');
    await signUp(app, 'rachel@example.com');
    await cookAt(db, 1, 1, '2026-12-08T10:00:00Z', 20);
    await cookAt(db, 2, 1, '2026-12-08T11:00:00Z', 10);
    await cookAt(db, 2, 2, '2026-12-08T12:00:00Z', 25);

    const response = await request(app).get('/leaderboard');
    expect(response.body).toEqual([
      { rank: 1, name: 'ra***@example.com', cooks: 2, points: 35 },
      { rank: 2, name: 'va***@example.com', cooks: 1, points: 20 },
    ]);
  });
});

describe('GET /me/streak', () => {
  test('returns 401 when not logged in', async () => {
    const { app } = await setUp();
    expect((await request(app).get('/me/streak')).status).toBe(401);
  });

  test('counts consecutive days up to today', async () => {
    const { app, db } = await setUp();
    const auth = await signUp(app, 'vansh@example.com');
    await cookAt(db, 1, 1, '2026-12-07T10:00:00Z');
    await cookAt(db, 1, 2, '2026-12-08T10:00:00Z');
    await cookAt(db, 1, 3, '2026-12-09T10:00:00Z');

    const response = await request(app).get('/me/streak').set(...auth);
    expect(response.body).toEqual({ current: 3, longest: 3 });
  });
});

describe('GET /challenges/current', () => {
  test('returns 401 when not logged in', async () => {
    const { app } = await setUp();
    expect((await request(app).get('/challenges/current')).status).toBe(401);
  });

  test('shows this week\'s challenge with zero progress at the start', async () => {
    const { app } = await setUp();
    const auth = await signUp(app, 'vansh@example.com');
    const response = await request(app).get('/challenges/current').set(...auth);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ progress: 0, completed: false });
    expect(response.body.title).toEqual(expect.any(String));
    expect(response.body.weekStarts).toBe('2026-12-07');
  });

  test('only counts cooks from the current week', async () => {
    const { app, db } = await setUp();
    const auth = await signUp(app, 'vansh@example.com');
    await cookAt(db, 1, 1, '2026-12-01T10:00:00Z');
    await cookAt(db, 1, 1, '2026-12-08T10:00:00Z');

    const response = await request(app).get('/challenges/current').set(...auth);
    const thisWeekOnly = response.body.type === 'points' ? 10 : 1;
    expect(response.body.progress).toBe(thisWeekOnly);
  });
});
