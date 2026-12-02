const fs = require('fs/promises');
const path = require('path');
const { assertSafeName } = require('./safeName');

const PUBLIC_PATH = '/uploads';

// Keeps uploaded files in a folder on the server's disk. Good for local runs and the demo;
// free hosts such as Render wipe the disk on every deploy, so production uses Supabase Storage.
function createDiskStorage(directory) {
  async function save(name, buffer) {
    assertSafeName(name);
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(path.join(directory, name), buffer);
    return `${PUBLIC_PATH}/${name}`;
  }

  return { save };
}

module.exports = { createDiskStorage };
