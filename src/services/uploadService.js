const crypto = require('crypto');
const { ValidationError } = require('../errors');
const { detectImageType } = require('./imageType');

const PUBLIC_PATH = '/uploads';

function createUploadService({ storage }) {
  async function saveImage(buffer) {
    const type = detectImageType(buffer);
    if (type === null) {
      throw new ValidationError('Upload a PNG, JPEG or WebP image');
    }
    // A random name means two people can never overwrite each other's photo.
    const name = `${crypto.randomUUID()}.${type.extension}`;
    await storage.save(name, buffer);
    return { url: `${PUBLIC_PATH}/${name}` };
  }

  return { saveImage };
}

module.exports = { createUploadService, PUBLIC_PATH };
