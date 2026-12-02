// Names come from the upload service (a UUID plus an extension); anything else is refused.
const SAFE_NAME = /^[\w-]+\.\w+$/;

function assertSafeName(name) {
  if (!SAFE_NAME.test(name)) {
    throw new Error('Invalid file name');
  }
}

module.exports = { assertSafeName };
