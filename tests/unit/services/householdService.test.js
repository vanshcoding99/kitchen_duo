const { createHouseholdService } = require('../../../src/services/householdService');
const { createHouseholdRepository } = require('../../../src/repositories/householdRepository');
const { createReportRepository } = require('../../../src/repositories/reportRepository');
const { LIMITS } = require('../../../src/config');
const { ConflictError } = require('../../../src/errors');

const USER = { id: 4, email: 'vansh@example.com' };

function buildService(createResults) {
  const create = jest.fn();
  for (const result of createResults) {
    if (result instanceof Error) {
      create.mockRejectedValueOnce(result);
    } else {
      create.mockResolvedValueOnce(result);
    }
  }
  const repository = { create, setHousehold: jest.fn(async () => {}) };
  let next = 0;
  const service = createHouseholdService({
    householdRepository: repository,
    limits: LIMITS,
    generateCode: () => `CODE0${(next += 1)}`.slice(-6),
  });
  return { service, repository };
}

describe('createFor', () => {
  test('names the kitchen after the email and puts the person in it', async () => {
    const kitchen = { id: 9, name: "vansh's kitchen", invite_code: 'ABC234' };
    const { service, repository } = buildService([kitchen]);
    await expect(service.createFor(USER)).resolves.toBe(kitchen);
    expect(repository.create).toHaveBeenCalledWith({ name: "vansh's kitchen", inviteCode: expect.any(String) });
    expect(repository.setHousehold).toHaveBeenCalledWith(4, 9);
  });

  test('tries a new code when the first one is already taken', async () => {
    const kitchen = { id: 9, name: "vansh's kitchen", invite_code: 'CODE02' };
    const { service, repository } = buildService([new ConflictError('taken'), kitchen]);
    await expect(service.createFor(USER)).resolves.toBe(kitchen);
    const codes = repository.create.mock.calls.map(([input]) => input.inviteCode);
    expect(new Set(codes).size).toBe(2);
  });

  test('gives up after five clashes in a row', async () => {
    const clashes = Array.from({ length: 5 }, () => new ConflictError('taken'));
    const { service, repository } = buildService(clashes);
    await expect(service.createFor(USER)).rejects.toThrow(ConflictError);
    expect(repository.create).toHaveBeenCalledTimes(5);
    expect(repository.setHousehold).not.toHaveBeenCalled();
  });

  test('does not retry an error that is not a clash', async () => {
    const { service, repository } = buildService([new Error('database down')]);
    await expect(service.createFor(USER)).rejects.toThrow('database down');
    expect(repository.create).toHaveBeenCalledTimes(1);
  });
});

describe('repositories turn duplicate rows into ConflictError', () => {
  const duplicate = Object.assign(new Error('duplicate key'), { code: '23505' });

  test('a taken invite code', async () => {
    const repository = createHouseholdRepository({ query: jest.fn().mockRejectedValue(duplicate) });
    await expect(repository.create({ name: 'x', inviteCode: 'ABC234' })).rejects.toThrow(ConflictError);
  });

  test('other database errors pass through unchanged', async () => {
    const failure = new Error('timeout');
    const households = createHouseholdRepository({ query: jest.fn().mockRejectedValue(failure) });
    const reports = createReportRepository({ query: jest.fn().mockRejectedValue(failure) });
    await expect(households.create({ name: 'x', inviteCode: 'ABC234' })).rejects.toBe(failure);
    await expect(reports.create({ cookId: 1, reporterId: 2, reason: 'xyz', at: new Date() })).rejects.toBe(failure);
  });
});
