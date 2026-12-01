const fs = require('fs/promises');
const path = require('path');

const SAFE_NAME = /^[\w-]+\.\w+$/;

// Keeps uploaded files in a folder on the server's disk.
// Note: free hosts such as Render wipe the disk on every deploy, so a real launch
// would swap this for cloud storage. The upload service only needs a save(name, buffer) function.
function createDiskStorage(directory) {
  async function save(name, buffer) {
    if (!SAFE_NAME.test(name)) {
      throw new Error('Invalid file name');
    }
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(path.join(directory, name), buffer);
  }

  return { save };
}

module.exports = { createDiskStorage };
