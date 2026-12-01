const { createPool } = require('../../src/db');

describe('createPool', () => {
  test('creates a pool without connecting straight away', async () => {
    const pool = createPool('postgres://user:pass@localhost:5432/kitchen_duo');
    expect(typeof pool.query).toBe('function');
    await pool.end();
  });

  test('rejects a missing connection string', () => {
    expect(() => createPool('')).toThrow(TypeError);
  });
});
