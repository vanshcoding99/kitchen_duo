const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');
const JPEG_SIGNATURE = Buffer.from('ffd8ff', 'hex');
const WEBP_HEADER_END = 12;

function startsWith(buffer, signature) {
  return buffer.length >= signature.length && buffer.subarray(0, signature.length).equals(signature);
}

function isWebp(buffer) {
  return (
    buffer.length >= WEBP_HEADER_END &&
    buffer.toString('latin1', 0, 4) === 'RIFF' &&
    buffer.toString('latin1', 8, WEBP_HEADER_END) === 'WEBP'
  );
}

// The browser's Content-Type header can say anything, so the first bytes of the file decide.
function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return null;
  }
  if (startsWith(buffer, PNG_SIGNATURE)) {
    return { mime: 'image/png', extension: 'png' };
  }
  if (startsWith(buffer, JPEG_SIGNATURE)) {
    return { mime: 'image/jpeg', extension: 'jpg' };
  }
  if (isWebp(buffer)) {
    return { mime: 'image/webp', extension: 'webp' };
  }
  return null;
}

module.exports = { detectImageType };
