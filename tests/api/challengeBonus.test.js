const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');
const { REWARDS, LIMITS } = require('../../src/config');

const ADMIN = ['x-api-key', TEST_ENV.ADMIN_KEY];
const START = Date.parse('2026-12-08T09:00:00Z');

// Each call moves the clock on by a minute, so every cook has its own time.
function tickingClock() {
  let ticks = 0;
  return () => new Date(START + (ticks += 1) * 60 * 1000);
}

async function setUp(recipeCount = 6) {
  const { app } = buildTestApp({ clock: tickingClock() });
  for (let number = 1; number <= recipeCount; number += 1) {
    await request(app).post('/recipes').set(...ADMIN).send({ name: `Dish ${number}` });
  }
  const account = { email: 'vansh@example.com', password: 'kitchenduo1' };
  await request(app).post('/register').send(account);
  const login = await request(app).post('/login').send(account);
  return { app, auth: ['Authorization', `Bearer ${login.body.token}`] };
}

describe('weekly challenge bonus', () => {
  test('the cook that completes the challenge earns the bonus once, and later cooks do not', async () => {
    const { app, auth } = await setUp();
    const bonuses = [];
    for (let recipeId = 1; recipeId <= 6; recipeId += 1) {
      const cook = await request(app).post('/cooks').set(...auth).send({ recipeId });
      expect(cook.status).toBe(201);
      bonuses.push(cook.body.challengeBonus);
    }
    expect(bonuses.filter((bonus) => bonus === REWARDS.challengeBonus)).toHaveLength(1);
    expect(bonuses.filter((bonus) => bonus === 0)).toHaveLength(5);

    const challenge = await request(app).get('/challenges/current').set(...auth);
    expect(challenge.body.completed).toBe(true);
    expect(challenge.body.bonusAwarded).toBe(true);
    expect(challenge.body.bonusPoints).toBe(REWARDS.challengeBonus);
  });

  test('the bonus counts towards total points and the leaderboard', async () => {
    const { app, auth } = await setUp();
    let cookPoints = 0;
    for (let recipeId = 1; recipeId <= 6; recipeId += 1) {
      const cook = await request(app).post('/cooks').set(...auth).send({ recipeId });
      cookPoints += cook.body.pointsEarned;
    }
    const summary = await request(app).get('/me/points').set(...auth);
    expect(summary.body.totalPoints).toBe(cookPoints + REWARDS.challengeBonus);
    const board = await request(app).get('/leaderboard');
    expect(board.body[0].points).toBe(cookPoints + REWARDS.challengeBonus);
  });

  test('a cook for a missing recipe saves nothing', async () => {
    const { app, auth } = await setUp();
    expect((await request(app).post('/cooks').set(...auth).send({ recipeId: 999 })).status).toBe(404);
    const summary = await request(app).get('/me/points').set(...auth);
    expect(summary.body).toMatchObject({ totalPoints: 0, cooks: 0 });
  });
});

describe('GET /me/points/history', () => {
  test('lists cooks and bonuses newest first, one page at a time', async () => {
    const { app, auth } = await setUp(1);
    const cookCount = LIMITS.historyPageSize + 2;
    for (let number = 0; number < cookCount; number += 1) {
      await request(app).post('/cooks').set(...auth).send({ recipeId: 1 });
    }
    const first = await request(app).get('/me/points/history').set(...auth);
    expect(first.status).toBe(200);
    expect(first.body.entries).toHaveLength(LIMITS.historyPageSize);
    expect(first.body.entries[0]).toMatchObject({ label: expect.any(String), points: expect.any(Number) });
    const times = first.body.entries.map((entry) => Date.parse(entry.at));
    expect([...times].sort((a, b) => b - a)).toEqual(times);

    const last = await request(app).get(`/me/points/history?page=${first.body.totalPages}`).set(...auth);
    expect(last.body.entries.length).toBeGreaterThan(0);
    expect(first.body.totalEntries).toBeGreaterThanOrEqual(cookCount);
  });

  test('returns 400 for a bad page and 401 without a login', async () => {
    const { app, auth } = await setUp(1);
    expect((await request(app).get('/me/points/history?page=0').set(...auth)).status).toBe(400);
    expect((await request(app).get('/me/points/history')).status).toBe(401);
  });
});
