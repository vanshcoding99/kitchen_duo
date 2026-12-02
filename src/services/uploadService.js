const crypto = require('crypto');
const { ValidationError } = require('../errors');
const { detectImageType } = require('./imageType');

function createUploadService({ storage }) {
  async function saveImage(buffer) {
    const type = detectImageType(buffer);
    if (type === null) {
      throw new ValidationError('Upload a PNG, JPEG or WebP image');
    }
    // A random name means two people can never overwrite each other's photo.
    const name = `${crypto.randomUUID()}.${type.extension}`;
    return { url: await storage.save(name, buffer, type.mime) };
  }

  return { saveImage };
}

module.exports = { createUploadService };
