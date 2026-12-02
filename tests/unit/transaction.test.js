const { withTransaction } = require('../../src/repositories/transaction');

function fakePool() {
  const statements = [];
  const client = {
    query: jest.fn(async (sql) => {
      statements.push(sql);
      return { rows: [] };
    }),
    release: jest.fn(),
  };
  return { pool: { connect: jest.fn(async () => client) }, client, statements };
}

describe('withTransaction', () => {
  test('runs the work between BEGIN and COMMIT and returns its result', async () => {
    const { pool, client, statements } = fakePool();
    const result = await withTransaction(pool, async (db) => {
      await db.query('INSERT 1');
      return 'done';
    });
    expect(result).toBe('done');
    expect(statements).toEqual(['BEGIN', 'INSERT 1', 'COMMIT']);
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test('rolls back, releases the connection and passes the error on when the work fails', async () => {
    const { pool, client, statements } = fakePool();
    const failure = new Error('insert failed');
    await expect(
      withTransaction(pool, async (db) => {
        await db.query('INSERT 1');
        throw failure;
      })
    ).rejects.toBe(failure);
    expect(statements).toEqual(['BEGIN', 'INSERT 1', 'ROLLBACK']);
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});
