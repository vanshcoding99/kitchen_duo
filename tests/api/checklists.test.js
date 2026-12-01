const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');
const { LIMITS } = require('../../src/config');

const ACCOUNT = { email: 'cook@example.com', password: 'kitchenduo1' };

async function setUp() {
  const { app } = buildTestApp();
  await request(app).post('/register').send(ACCOUNT);
  const login = await request(app).post('/login').send(ACCOUNT);
  return { app, auth: ['Authorization', `Bearer ${login.body.token}`] };
}

async function createList(app, auth, body = { title: 'Saturday shop', items: ['Paneer', 'Rice'] }) {
  return request(app).post('/checklists').set(...auth).send(body);
}

describe('POST /checklists', () => {
  test('creates a list with a share code and unchecked items', async () => {
    const { app, auth } = await setUp();
    const response = await createList(app, auth);
    expect(response.status).toBe(201);
    expect(response.body.code).toMatch(/^[a-f0-9]{8}$/);
    expect(response.body.title).toBe('Saturday shop');
    expect(response.body.items).toEqual([
      expect.objectContaining({ text: 'Paneer', checked: false }),
      expect.objectContaining({ text: 'Rice', checked: false }),
    ]);
  });

  test('returns 401 when not logged in', async () => {
    const { app } = await setUp();
    const response = await request(app).post('/checklists').send({ title: 'x', items: ['a'] });
    expect(response.status).toBe(401);
  });

  test('returns 400 when the title is missing', async () => {
    const { app, auth } = await setUp();
    expect((await createList(app, auth, { items: ['a'] })).status).toBe(400);
  });

  test('returns 400 when there are no items', async () => {
    const { app, auth } = await setUp();
    expect((await createList(app, auth, { title: 'Empty', items: [] })).status).toBe(400);
  });

  test('returns 400 when an item is blank', async () => {
    const { app, auth } = await setUp();
    expect((await createList(app, auth, { title: 'Bad', items: ['ok', '  '] })).status).toBe(400);
  });

  test('returns 400 when there are too many items', async () => {
    const { app, auth } = await setUp();
    const items = Array.from({ length: LIMITS.maxChecklistItems + 1 }, (_, index) => `item ${index}`);
    expect((await createList(app, auth, { title: 'Huge', items })).status).toBe(400);
  });

  test('gives each list its own code', async () => {
    const { app, auth } = await setUp();
    const first = await createList(app, auth);
    const second = await createList(app, auth);
    expect(first.body.code).not.toBe(second.body.code);
  });
});

describe('GET /checklists/:code', () => {
  test('anyone with the code can read the list, no login needed', async () => {
    const { app, auth } = await setUp();
    const created = await createList(app, auth);
    const response = await request(app).get(`/checklists/${created.body.code}`);
    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(2);
  });

  test('returns 404 for an unknown code', async () => {
    const { app } = await setUp();
    expect((await request(app).get('/checklists/abcdef12')).status).toBe(404);
  });

  test('returns 404 for a code in the wrong format', async () => {
    const { app } = await setUp();
    expect((await request(app).get('/checklists/not-a-code')).status).toBe(404);
  });
});

describe('PATCH /checklists/:code/items/:itemId', () => {
  test('ticks an item and the change shows for the next reader', async () => {
    const { app, auth } = await setUp();
    const created = await createList(app, auth);
    const itemId = created.body.items[0].id;

    const patch = await request(app).patch(`/checklists/${created.body.code}/items/${itemId}`).send({ checked: true });
    expect(patch.status).toBe(200);
    expect(patch.body).toMatchObject({ id: itemId, checked: true });

    const reread = await request(app).get(`/checklists/${created.body.code}`);
    expect(reread.body.items[0].checked).toBe(true);
    expect(reread.body.items[1].checked).toBe(false);
  });

  test('can untick an item again', async () => {
    const { app, auth } = await setUp();
    const created = await createList(app, auth);
    const url = `/checklists/${created.body.code}/items/${created.body.items[0].id}`;
    await request(app).patch(url).send({ checked: true });
    const response = await request(app).patch(url).send({ checked: false });
    expect(response.body.checked).toBe(false);
  });

  test('returns 400 when checked is not true or false', async () => {
    const { app, auth } = await setUp();
    const created = await createList(app, auth);
    const url = `/checklists/${created.body.code}/items/${created.body.items[0].id}`;
    expect((await request(app).patch(url).send({ checked: 'yes' })).status).toBe(400);
  });

  test('returns 404 for an item that is not on this list', async () => {
    const { app, auth } = await setUp();
    const first = await createList(app, auth);
    const second = await createList(app, auth, { title: 'Other', items: ['Milk'] });
    const otherItemId = second.body.items[0].id;
    const response = await request(app)
      .patch(`/checklists/${first.body.code}/items/${otherItemId}`)
      .send({ checked: true });
    expect(response.status).toBe(404);
  });
});

describe('POST /checklists/:code/items', () => {
  test('lets anyone with the code add an item', async () => {
    const { app, auth } = await setUp();
    const created = await createList(app, auth);
    const response = await request(app).post(`/checklists/${created.body.code}/items`).send({ text: 'Naan' });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ text: 'Naan', checked: false });

    const reread = await request(app).get(`/checklists/${created.body.code}`);
    expect(reread.body.items.map((item) => item.text)).toEqual(['Paneer', 'Rice', 'Naan']);
  });

  test('returns 400 for blank text', async () => {
    const { app, auth } = await setUp();
    const created = await createList(app, auth);
    expect((await request(app).post(`/checklists/${created.body.code}/items`).send({ text: '' })).status).toBe(400);
  });

  test('returns 400 when the list is already full', async () => {
    const { app, auth } = await setUp();
    const items = Array.from({ length: LIMITS.maxChecklistItems }, (_, index) => `item ${index}`);
    const created = await createList(app, auth, { title: 'Full', items });
    const response = await request(app).post(`/checklists/${created.body.code}/items`).send({ text: 'one more' });
    expect(response.status).toBe(400);
  });

  test('returns 404 for an unknown list', async () => {
    const { app } = await setUp();
    expect((await request(app).post('/checklists/abcdef12/items').send({ text: 'x' })).status).toBe(404);
  });
});
