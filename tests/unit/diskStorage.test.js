const fs = require('fs');
const os = require('os');
const path = require('path');
const { createDiskStorage } = require('../../src/storage/diskStorage');

describe('createDiskStorage', () => {
  let root;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'kitchen-duo-'));
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  test('writes the file into the folder and returns its /uploads link', async () => {
    const storage = createDiskStorage(root);
    await expect(storage.save('photo.png', Buffer.from('abc'), 'image/png')).resolves.toBe('/uploads/photo.png');
    expect(fs.readFileSync(path.join(root, 'photo.png'), 'utf8')).toBe('abc');
  });

  test('creates the folder when it does not exist yet', async () => {
    const folder = path.join(root, 'nested', 'uploads');
    await createDiskStorage(folder).save('photo.png', Buffer.from('abc'));
    expect(fs.existsSync(path.join(folder, 'photo.png'))).toBe(true);
  });

  test('refuses a name that would leave the folder', async () => {
    const storage = createDiskStorage(root);
    await expect(storage.save('../escape.png', Buffer.from('abc'))).rejects.toThrow(/invalid file name/i);
  });
});
