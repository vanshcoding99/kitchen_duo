const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');
const { CHALLENGES } = require('../../src/config');

const PASSWORD = 'kitchenduo1';
const KEY = ['x-api-key', TEST_ENV.ADMIN_KEY];
const PHOTO = 'https://example.com/dal.jpg';
const START = Date.parse('2026-12-08T09:00:00Z');

function tickingClock() {
  let ticks = 0;
  return () => new Date(START + (ticks += 1) * 1000);
}

async function setUp() {
  const { app } = buildTestApp({ env: { ADMIN_EMAILS: 'boss@example.com' }, clock: tickingClock() });
  await request(app).post('/recipes').set(...KEY).send({ name: 'Dal' });
  const auth = {};
  for (const name of ['boss', 'vansh', 'rachel']) {
    const email = `${name}@example.com`;
    await request(app).post('/register').send({ email, password: PASSWORD });
    const login = await request(app).post('/login').send({ email, password: PASSWORD });
    auth[name] = ['Authorization', `Bearer ${login.body.token}`];
  }
  return { app, auth };
}

describe('admin challenges', () => {
  test('uses the built-in challenges until an admin adds one', async () => {
    const { app, auth } = await setUp();
    const response = await request(app).get('/admin/challenges').set(...auth.boss);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ usingDefaults: true, challenges: [] });
    expect(response.body.defaults).toHaveLength(CHALLENGES.length);
  });

  test('an added challenge becomes the weekly challenge, and turning it off goes back to the defaults', async () => {
    const { app, auth } = await setUp();
    const created = await request(app)
      .post('/admin/challenges')
      .set(...auth.boss)
      .send({ title: 'Cook 1 meal', type: 'cooks', target: 1 });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ title: 'Cook 1 meal', type: 'cooks', target: 1, active: true });

    const current = await request(app).get('/challenges/current').set(...auth.vansh);
    expect(current.body.title).toBe('Cook 1 meal');

    const off = await request(app).patch(`/admin/challenges/${created.body.id}`).set(...auth.boss).send({ active: false });
    expect(off.status).toBe(200);
    expect(off.body.active).toBe(false);
    const after = await request(app).get('/challenges/current').set(...auth.vansh);
    expect(CHALLENGES.map((challenge) => challenge.title)).toContain(after.body.title);
  });

  test('rejects bad input, unknown ids and non-admins', async () => {
    const { app, auth } = await setUp();
    expect((await request(app).post('/admin/challenges').set(...auth.boss).send({ title: 'x', type: 'fly', target: 1 })).status).toBe(400);
    expect((await request(app).patch('/admin/challenges/99').set(...auth.boss).send({ active: false })).status).toBe(404);
    expect((await request(app).get('/admin/challenges').set(...auth.vansh)).status).toBe(403);
  });
});

describe('reported photos', () => {
  async function withPhoto() {
    const context = await setUp();
    const cook = await request(context.app).post('/cooks').set(...context.auth.vansh).send({ recipeId: 1, photoUrl: PHOTO });
    return { ...context, cookId: cook.body.cook.id };
  }

  test('photos show in the recent feed with the cook\'s email hidden', async () => {
    const { app } = await withPhoto();
    const feed = await request(app).get('/cooks/recent');
    expect(feed.status).toBe(200);
    expect(feed.body).toEqual([
      expect.objectContaining({ id: 1, name: 'va***@example.com', recipe: 'Dal', photoUrl: PHOTO }),
    ]);
  });

  test('a report reaches the admin, and hiding it removes the photo from the feed', async () => {
    const { app, auth, cookId } = await withPhoto();
    const report = await request(app).post(`/cooks/${cookId}/report`).set(...auth.rachel).send({ reason: 'Not a photo of food' });
    expect(report.status).toBe(201);

    const open = await request(app).get('/admin/reports').set(...auth.boss);
    expect(open.body).toEqual([
      expect.objectContaining({ cookId, photoUrl: PHOTO, recipe: 'Dal', reason: 'Not a photo of food', reportedBy: 'ra***@example.com' }),
    ]);

    const hidden = await request(app).post(`/admin/reports/${open.body[0].id}/resolve`).set(...auth.boss).send({ action: 'hide' });
    expect(hidden.status).toBe(200);
    expect(hidden.body.status).toBe('hidden');
    expect((await request(app).get('/cooks/recent')).body).toEqual([]);
    expect((await request(app).get('/admin/reports').set(...auth.boss)).body).toEqual([]);

    const again = await request(app).post(`/admin/reports/${open.body[0].id}/resolve`).set(...auth.boss).send({ action: 'hide' });
    expect(again.status).toBe(409);
  });

  test('dismissing a report keeps the photo', async () => {
    const { app, auth, cookId } = await withPhoto();
    await request(app).post(`/cooks/${cookId}/report`).set(...auth.rachel).send({ reason: 'Looks odd' });
    await request(app).post('/admin/reports/1/resolve').set(...auth.boss).send({ action: 'dismiss' });
    expect((await request(app).get('/cooks/recent')).body).toHaveLength(1);
  });

  test.each([
    ['the same person twice', 'rachel', 'twice', 409],
    ['your own photo', 'vansh', 'once', 400],
    ['with too short a reason', 'rachel', 'short', 400],
  ])('refuses a report of %s', async (_label, who, kind, status) => {
    const { app, auth, cookId } = await withPhoto();
    const reason = kind === 'short' ? 'no' : 'Not a photo of food';
    if (kind === 'twice') {
      await request(app).post(`/cooks/${cookId}/report`).set(...auth[who]).send({ reason });
    }
    expect((await request(app).post(`/cooks/${cookId}/report`).set(...auth[who]).send({ reason })).status).toBe(status);
  });

  test('a cook without a photo, a missing cook and a missing login are refused', async () => {
    const { app, auth } = await setUp();
    const plain = await request(app).post('/cooks').set(...auth.vansh).send({ recipeId: 1 });
    const reason = { reason: 'Not a photo of food' };
    expect((await request(app).post(`/cooks/${plain.body.cook.id}/report`).set(...auth.rachel).send(reason)).status).toBe(400);
    expect((await request(app).post('/cooks/99/report').set(...auth.rachel).send(reason)).status).toBe(404);
    expect((await request(app).post('/cooks/1/report').send(reason)).status).toBe(401);
  });

  test('resolving needs a known report and a known action', async () => {
    const { app, auth } = await setUp();
    expect((await request(app).post('/admin/reports/5/resolve').set(...auth.boss).send({ action: 'hide' })).status).toBe(404);
    expect((await request(app).post('/admin/reports/5/resolve').set(...auth.boss).send({ action: 'burn' })).status).toBe(400);
  });
});

describe('audit log', () => {
  test('records who did each admin action, newest first', async () => {
    const { app, auth } = await setUp();
    await request(app).post('/admin/challenges').set(...auth.boss).send({ title: 'Cook 1 meal', type: 'cooks', target: 1 });
    await request(app).post('/recipes').set(...auth.boss).send({ name: 'Chai' });

    const log = await request(app).get('/admin/audit-log').set(...auth.boss);
    expect(log.status).toBe(200);
    expect(log.body.slice(0, 3).map((entry) => [entry.actor, entry.action, entry.details])).toEqual([
      ['boss@example.com', 'recipe.create', 'Chai'],
      ['boss@example.com', 'challenge.create', 'Cook 1 meal'],
      ['admin key', 'recipe.create', 'Dal'],
    ]);
  });

  test('is for admins only', async () => {
    const { app, auth } = await setUp();
    expect((await request(app).get('/admin/audit-log').set(...auth.vansh)).status).toBe(403);
  });
});
