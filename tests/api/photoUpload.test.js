const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { buildTestApp, TEST_ENV } = require('../helpers/testApp');
const { LIMITS } = require('../../src/config');

const ACCOUNT = { email: 'cook@example.com', password: 'kitchenduo1' };
const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from('fake image data')]);

describe('photo upload', () => {
  let uploadDir;

  beforeEach(() => {
    uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kitchen-duo-uploads-'));
  });

  afterEach(() => {
    fs.rmSync(uploadDir, { recursive: true, force: true });
  });

  async function setUp() {
    const { app } = buildTestApp({ env: { UPLOAD_DIR: uploadDir } });
    await request(app).post('/recipes').set('x-api-key', TEST_ENV.ADMIN_KEY).send({ name: 'Dal' });
    await request(app).post('/register').send(ACCOUNT);
    const login = await request(app).post('/login').send(ACCOUNT);
    return { app, auth: ['Authorization', `Bearer ${login.body.token}`] };
  }

  function upload(app, auth, body, type = 'image/png') {
    return request(app).post('/uploads').set(...auth).set('Content-Type', type).send(body);
  }

  test('stores a PNG and serves it back from the returned link', async () => {
    const { app, auth } = await setUp();
    const response = await upload(app, auth, PNG);
    expect(response.status).toBe(201);
    expect(response.body.url).toMatch(/^\/uploads\/.+\.png$/);

    const fetched = await request(app).get(response.body.url).buffer(true).parse((res, done) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => done(null, Buffer.concat(chunks)));
    });
    expect(fetched.status).toBe(200);
    expect(fetched.body.equals(PNG)).toBe(true);
  });

  test('returns 401 when not logged in', async () => {
    const { app } = await setUp();
    const response = await request(app).post('/uploads').set('Content-Type', 'image/png').send(PNG);
    expect(response.status).toBe(401);
  });

  test('returns 400 when no image is sent', async () => {
    const { app, auth } = await setUp();
    const response = await request(app).post('/uploads').set(...auth).send({});
    expect(response.status).toBe(400);
  });

  test('returns 400 when the file says it is a PNG but is not', async () => {
    const { app, auth } = await setUp();
    const response = await upload(app, auth, Buffer.from('just some text'));
    expect(response.status).toBe(400);
  });

  test('returns 413 for an image over the size limit', async () => {
    const { app, auth } = await setUp();
    const big = Buffer.concat([PNG, Buffer.alloc(LIMITS.maxUploadBytes)]);
    const response = await upload(app, auth, big);
    expect(response.status).toBe(413);
    expect(response.body.error).toMatch(/too large/i);
  });

  test('an uploaded photo link can be used when logging a cook', async () => {
    const { app, auth } = await setUp();
    const { body } = await upload(app, auth, PNG);
    const cook = await request(app).post('/cooks').set(...auth).send({ recipeId: 1, photoUrl: body.url });
    expect(cook.status).toBe(201);
    expect(cook.body.pointsEarned).toBe(20);
    expect(cook.body.cook.photo_url).toBe(body.url);
  });

  test('a made up /uploads link is rejected when logging a cook', async () => {
    const { app, auth } = await setUp();
    const cook = await request(app).post('/cooks').set(...auth).send({ recipeId: 1, photoUrl: '/uploads/../secret' });
    expect(cook.status).toBe(400);
  });
});
