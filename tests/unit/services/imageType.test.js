const { detectImageType } = require('../../../src/services/imageType');

const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(8)]);
const JPEG = Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(8)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(4)]);

describe('detectImageType', () => {
  test('recognises a PNG', () => {
    expect(detectImageType(PNG)).toEqual({ mime: 'image/png', extension: 'png' });
  });

  test('recognises a JPEG', () => {
    expect(detectImageType(JPEG)).toEqual({ mime: 'image/jpeg', extension: 'jpg' });
  });

  test('recognises a WebP', () => {
    expect(detectImageType(WEBP)).toEqual({ mime: 'image/webp', extension: 'webp' });
  });

  test('does not accept a GIF', () => {
    expect(detectImageType(Buffer.from('GIF89a......'))).toBeNull();
  });

  test('does not accept plain text', () => {
    expect(detectImageType(Buffer.from('hello, not an image'))).toBeNull();
  });

  test('does not accept a RIFF file that is not WebP', () => {
    const wave = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVE'), Buffer.alloc(4)]);
    expect(detectImageType(wave)).toBeNull();
  });

  test('does not accept an empty or too short buffer', () => {
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
    expect(detectImageType(Buffer.from([0xff, 0xd8]))).toBeNull();
  });

  test('does not accept something that is not a buffer', () => {
    expect(detectImageType({})).toBeNull();
    expect(detectImageType(undefined)).toBeNull();
  });
});
