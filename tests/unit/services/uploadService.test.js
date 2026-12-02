const { createUploadService } = require('../../../src/services/uploadService');
const { ValidationError } = require('../../../src/errors');

const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(8)]);

function buildService() {
  const storage = { save: jest.fn(async (name) => `https://photos.example.com/${name}`) };
  return { service: createUploadService({ storage }), storage };
}

describe('createUploadService', () => {
  test('saves the image under a random name and returns the link the storage gives back', async () => {
    const { service, storage } = buildService();
    const { url } = await service.saveImage(PNG);
    expect(url).toMatch(/^https:\/\/photos\.example\.com\/[0-9a-f-]{36}\.png$/);
    expect(storage.save).toHaveBeenCalledWith(url.replace('https://photos.example.com/', ''), PNG, 'image/png');
  });

  test('gives every upload a different name', async () => {
    const { service } = buildService();
    const first = await service.saveImage(PNG);
    const second = await service.saveImage(PNG);
    expect(first.url).not.toBe(second.url);
  });

  test('rejects data that is not an image and saves nothing', async () => {
    const { service, storage } = buildService();
    await expect(service.saveImage(Buffer.from('not an image'))).rejects.toThrow(ValidationError);
    expect(storage.save).not.toHaveBeenCalled();
  });

  test('rejects a missing body', async () => {
    const { service } = buildService();
    await expect(service.saveImage(undefined)).rejects.toThrow(/png, jpeg or webp/i);
  });
});
