const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');
const { LIMITS } = require('../../src/config');

const ACCOUNT = { email: 'cook@example.com', password: 'kitchenduo1' };

async function registeredApp() {
  const { app } = buildTestApp();
  await request(app).post('/register').send(ACCOUNT);
  return app;
}

async function failLogins(app, times) {
  for (let count = 0; count < times; count += 1) {
    await request(app).post('/login').send({ email: ACCOUNT.email, password: 'wrong-password' });
  }
}

describe('login attempt limit', () => {
  test('wrong passwords below the limit still return 401', async () => {
    const app = await registeredApp();
    await failLogins(app, LIMITS.loginMaxFailures - 1);
    const response = await request(app).post('/login').send({ email: ACCOUNT.email, password: 'wrong-password' });
    expect(response.status).toBe(401);
  });

  test('returns 429 after too many wrong passwords, even with the right password', async () => {
    const app = await registeredApp();
    await failLogins(app, LIMITS.loginMaxFailures);
    const response = await request(app).post('/login').send(ACCOUNT);
    expect(response.status).toBe(429);
    expect(response.body.error).toMatch(/try again later/i);
  });

  test('a successful login clears earlier failures', async () => {
    const app = await registeredApp();
    await failLogins(app, LIMITS.loginMaxFailures - 1);
    await request(app).post('/login').send(ACCOUNT);
    await failLogins(app, LIMITS.loginMaxFailures - 1);
    const response = await request(app).post('/login').send(ACCOUNT);
    expect(response.status).toBe(200);
  });

  test('unknown emails are limited too', async () => {
    const { app } = buildTestApp();
    const attempt = { email: 'nobody@example.com', password: 'whatever12' };
    for (let count = 0; count < LIMITS.loginMaxFailures; count += 1) {
      await request(app).post('/login').send(attempt);
    }
    const response = await request(app).post('/login').send(attempt);
    expect(response.status).toBe(429);
  });
});
