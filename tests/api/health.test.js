const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');

describe('health and error handling', () => {
  test('GET /health says the server is up', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  test('GET /health/db says the database answers', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/health/db');
    expect(response.status).toBe(200);
    expect(response.body.database).toBe('ok');
  });

  test('GET /health/db returns 503 when the database is down', async () => {
    const brokenDb = { query: jest.fn().mockRejectedValue(new Error('connection refused')) };
    const { app, logger } = buildTestApp({ db: brokenDb });
    const response = await request(app).get('/health/db');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ error: 'Database is not reachable' });
    expect(logger.error).toHaveBeenCalled();
  });

  test('an unexpected error becomes a 500 without leaking details', async () => {
    const brokenDb = { query: jest.fn().mockRejectedValue(new Error('password authentication failed')) };
    const { app, logger } = buildTestApp({ db: brokenDb });
    const response = await request(app).get('/recipes');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Something went wrong' });
    expect(logger.error).toHaveBeenCalled();
  });

  test('an unknown route returns 404 as JSON', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/no-such-page');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Not found' });
  });

  test('a body that is not valid JSON returns 400', async () => {
    const { app } = buildTestApp();
    const response = await request(app)
      .post('/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Request body is not valid JSON' });
  });

  test('GET / serves the web page', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.text).toContain('<title>Recipes - Kitchen Duo</title>');
  });
});
