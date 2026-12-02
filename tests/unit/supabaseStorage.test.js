const { createSupabaseStorage } = require('../../src/storage/supabaseStorage');
const { createStorage } = require('../../src/storage');
const { createDiskStorage } = require('../../src/storage/diskStorage');

const SETTINGS = { url: 'https://abc.supabase.co', serviceKey: 'service-key', bucket: 'photos' };

function fakeFetch(status = 200) {
  return jest.fn(async () => ({ ok: status >= 200 && status < 300, status }));
}

describe('createSupabaseStorage', () => {
  test('uploads to the bucket with the service key and returns the public link', async () => {
    const fetchFn = fakeFetch();
    const storage = createSupabaseStorage({ ...SETTINGS, fetchFn });
    const body = Buffer.from('image');

    const url = await storage.save('a1.png', body, 'image/png');

    expect(url).toBe('https://abc.supabase.co/storage/v1/object/public/photos/a1.png');
    const [target, options] = fetchFn.mock.calls[0];
    expect(target).toBe('https://abc.supabase.co/storage/v1/object/photos/a1.png');
    expect(options.method).toBe('POST');
    expect(options.body).toBe(body);
    expect(options.headers).toMatchObject({
      Authorization: 'Bearer service-key',
      apikey: 'service-key',
      'Content-Type': 'image/png',
    });
  });

  test('throws when Supabase refuses the upload', async () => {
    const storage = createSupabaseStorage({ ...SETTINGS, fetchFn: fakeFetch(403) });
    await expect(storage.save('a1.png', Buffer.from('x'), 'image/png')).rejects.toThrow(/403/);
  });

  test('refuses a name that could point somewhere else in the bucket', async () => {
    const fetchFn = fakeFetch();
    const storage = createSupabaseStorage({ ...SETTINGS, fetchFn });
    await expect(storage.save('../a1.png', Buffer.from('x'), 'image/png')).rejects.toThrow(/invalid file name/i);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('createStorage', () => {
  test('uses Supabase when its settings are present', async () => {
    const fetchFn = fakeFetch();
    const storage = createStorage({ supabase: SETTINGS, uploadDir: '/tmp/unused' }, fetchFn);
    await expect(storage.save('a1.png', Buffer.from('x'), 'image/png')).resolves.toMatch(/^https:\/\/abc\.supabase\.co/);
  });

  test('uses the server disk otherwise', () => {
    const storage = createStorage({ supabase: null, uploadDir: '/tmp/kitchen-duo-test' });
    expect(Object.keys(storage)).toEqual(Object.keys(createDiskStorage('/tmp/x')));
  });
});
