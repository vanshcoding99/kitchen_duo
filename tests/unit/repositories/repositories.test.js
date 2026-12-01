const { createRecipeRepository } = require('../../../src/repositories/recipeRepository');
const { createUserRepository } = require('../../../src/repositories/userRepository');
const { isUniqueViolation } = require('../../../src/repositories/postgresErrors');
const { ConflictError } = require('../../../src/errors');

function dbThatFails(error) {
  return { query: jest.fn().mockRejectedValue(error) };
}

describe('isUniqueViolation', () => {
  test('recognises Postgres error 23505', () => {
    expect(isUniqueViolation({ code: '23505' })).toBe(true);
  });

  test.each([{ code: '23503' }, new Error('timeout'), null, undefined])('is false for %p', (error) => {
    expect(isUniqueViolation(error)).toBe(false);
  });
});

describe('repositories pass on errors they do not handle', () => {
  const connectionLost = Object.assign(new Error('connection lost'), { code: '08006' });

  test('recipe create turns a duplicate name into ConflictError', async () => {
    const repository = createRecipeRepository(dbThatFails({ code: '23505' }));
    await expect(repository.create({ name: 'Chai' })).rejects.toThrow(ConflictError);
  });

  test('recipe create rethrows any other database error', async () => {
    const repository = createRecipeRepository(dbThatFails(connectionLost));
    await expect(repository.create({ name: 'Chai' })).rejects.toBe(connectionLost);
  });

  test('user create rethrows any other database error', async () => {
    const repository = createUserRepository(dbThatFails(connectionLost));
    await expect(repository.create({ email: 'a@b.com', passwordHash: 'x' })).rejects.toBe(connectionLost);
  });

  test('findById returns null when no row matches', async () => {
    const repository = createRecipeRepository({ query: jest.fn().mockResolvedValue({ rows: [] }) });
    await expect(repository.findById(5)).resolves.toBeNull();
  });
});
