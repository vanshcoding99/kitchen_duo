const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');

const ACCOUNT = { email: 'vansh@example.com', password: 'kitchenduo1' };

async function registerAndLogin(app) {
  await request(app).post('/register').send(ACCOUNT);
  const response = await request(app).post('/login').send(ACCOUNT);
  return response.body.token;
}

describe('POST /register', () => {
  test('creates an account and does not return the password hash', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/register').send(ACCOUNT);
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ id: 1, email: ACCOUNT.email });
    expect(response.body).not.toHaveProperty('password_hash');
  });

  test('stores a bcrypt hash, not the password', async () => {
    const { app, db } = buildTestApp();
    await request(app).post('/register').send(ACCOUNT);
    const stored = await db.query('SELECT password_hash FROM users');
    expect(stored.rows[0].password_hash).not.toBe(ACCOUNT.password);
  });

  test('returns 409 when the email is already registered, ignoring case', async () => {
    const { app } = buildTestApp();
    await request(app).post('/register').send(ACCOUNT);
    const response = await request(app).post('/register').send({ ...ACCOUNT, email: 'VANSH@example.com' });
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'That email is already registered' });
  });

  test('returns 400 for a password under 8 characters', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/register').send({ ...ACCOUNT, password: 'short' });
    expect(response.status).toBe(400);
  });
});

describe('POST /login', () => {
  test('returns a token for the right password', async () => {
    const { app } = buildTestApp();
    const token = await registerAndLogin(app);
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);
  });

  test('returns 401 for a wrong password', async () => {
    const { app } = buildTestApp();
    await request(app).post('/register').send(ACCOUNT);
    const response = await request(app).post('/login').send({ ...ACCOUNT, password: 'wrongpass1' });
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Wrong email or password' });
  });

  test('returns 400 when the password is missing', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/login').send({ email: ACCOUNT.email });
    expect(response.status).toBe(400);
  });
});

describe('GET /me', () => {
  test('returns the logged-in user', async () => {
    const { app } = buildTestApp();
    const token = await registerAndLogin(app);
    const response = await request(app).get('/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: 1, email: ACCOUNT.email, isAdmin: false });
  });

  test('returns 401 without a token', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/me');
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Please log in' });
  });

  test('returns 401 for a made-up token', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/me').set('Authorization', 'Bearer made.up.token');
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Login expired or invalid' });
  });
});
