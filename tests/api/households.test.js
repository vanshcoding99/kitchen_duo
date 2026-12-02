const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');
const { LIMITS } = require('../../src/config');

const PASSWORD = 'kitchenduo1';

async function register(app, email, inviteCode) {
  return request(app).post('/register').send({ email, password: PASSWORD, inviteCode });
}

async function loginAs(app, email) {
  const response = await request(app).post('/login').send({ email, password: PASSWORD });
  return ['Authorization', `Bearer ${response.body.token}`];
}

describe('households and invite codes', () => {
  test('a new account gets its own kitchen with an invite code', async () => {
    const { app } = buildTestApp();
    const created = await register(app, 'vansh@example.com');
    expect(created.status).toBe(201);
    expect(created.body.household).toEqual({ name: "vansh's kitchen", inviteCode: expect.stringMatching(/^[A-Z2-9]{6}$/) });

    const response = await request(app).get('/me/household').set(...(await loginAs(app, 'vansh@example.com')));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      name: "vansh's kitchen",
      inviteCode: created.body.household.inviteCode,
      members: ['vansh@example.com'],
    });
  });

  test('signing up with an invite code joins that kitchen', async () => {
    const { app } = buildTestApp();
    const first = await register(app, 'vansh@example.com');
    const second = await register(app, 'rachel@example.com', ` ${first.body.household.inviteCode.toLowerCase()} `);
    expect(second.status).toBe(201);
    expect(second.body.household.name).toBe("vansh's kitchen");

    const view = await request(app).get('/me/household').set(...(await loginAs(app, 'rachel@example.com')));
    expect(view.body.members).toEqual(['rachel@example.com', 'vansh@example.com']);
  });

  test('an unknown invite code returns 404 and creates no account', async () => {
    const { app } = buildTestApp();
    const response = await register(app, 'rachel@example.com', 'ZZZZZZ');
    expect(response.status).toBe(404);
    const login = await request(app).post('/login').send({ email: 'rachel@example.com', password: PASSWORD });
    expect(login.status).toBe(401);
  });

  test('a badly formed invite code returns 400', async () => {
    const { app } = buildTestApp();
    expect((await register(app, 'rachel@example.com', 'abc')).status).toBe(400);
  });

  test('a full kitchen returns 409', async () => {
    const { app } = buildTestApp();
    const owner = await register(app, 'owner@example.com');
    const code = owner.body.household.inviteCode;
    for (let member = 1; member < LIMITS.maxHouseholdMembers; member += 1) {
      expect((await register(app, `member${member}@example.com`, code)).status).toBe(201);
    }
    const oneTooMany = await register(app, 'late@example.com', code);
    expect(oneTooMany.status).toBe(409);
    expect(oneTooMany.body.error).toMatch(/full/i);
  });

  test('an existing account can join another kitchen with a code', async () => {
    const { app } = buildTestApp();
    const first = await register(app, 'vansh@example.com');
    await register(app, 'rachel@example.com');
    const auth = await loginAs(app, 'rachel@example.com');

    const joined = await request(app)
      .post('/me/household/join')
      .set(...auth)
      .send({ inviteCode: first.body.household.inviteCode });
    expect(joined.status).toBe(200);
    expect(joined.body.members).toEqual(['rachel@example.com', 'vansh@example.com']);
  });

  test('joining needs a valid code and a login', async () => {
    const { app } = buildTestApp();
    await register(app, 'rachel@example.com');
    const auth = await loginAs(app, 'rachel@example.com');
    expect((await request(app).post('/me/household/join').set(...auth).send({ inviteCode: 'ZZZZZZ' })).status).toBe(404);
    expect((await request(app).post('/me/household/join').set(...auth).send({})).status).toBe(400);
    expect((await request(app).post('/me/household/join').send({ inviteCode: 'ZZZZZZ' })).status).toBe(401);
    expect((await request(app).get('/me/household')).status).toBe(401);
  });

  test('an account made before kitchens existed gets one the first time it is needed', async () => {
    const { app, db } = buildTestApp();
    await register(app, 'old@example.com');
    await db.query('UPDATE users SET household_id = NULL');
    const response = await request(app).get('/me/household').set(...(await loginAs(app, 'old@example.com')));
    expect(response.status).toBe(200);
    expect(response.body.members).toEqual(['old@example.com']);
  });
});
