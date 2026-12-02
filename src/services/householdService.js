const { ConflictError, NotFoundError, ValidationError } = require('../errors');
const { generateInviteCode, normalizeInviteCode } = require('./inviteCode');
const { requireObject } = require('./validation');

// With 32^6 possible codes a clash is very rare, but a few retries make it a non-issue.
const MAX_CODE_ATTEMPTS = 5;

function kitchenNameFor(email) {
  return `${email.split('@')[0]}'s kitchen`;
}

function createHouseholdService({ householdRepository, limits, generateCode = generateInviteCode }) {
  async function createWithFreshCode(name) {
    for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt += 1) {
      try {
        return await householdRepository.create({ name, inviteCode: generateCode() });
      } catch (error) {
        if (!(error instanceof ConflictError) || attempt === MAX_CODE_ATTEMPTS) {
          throw error;
        }
      }
    }
    throw new Error('Unreachable: the loop always returns or throws');
  }

  async function createFor(user) {
    const household = await createWithFreshCode(kitchenNameFor(user.email));
    await householdRepository.setHousehold(user.id, household.id);
    return household;
  }

  async function findJoinable(inviteCode) {
    const household = await householdRepository.findByInviteCode(inviteCode);
    if (!household) {
      throw new NotFoundError('No kitchen has that invite code');
    }
    if ((await householdRepository.countMembers(household.id)) >= limits.maxHouseholdMembers) {
      throw new ConflictError(`That kitchen is full (${limits.maxHouseholdMembers} people)`);
    }
    return household;
  }

  async function addMember(userId, household) {
    await householdRepository.setHousehold(userId, household.id);
    return household;
  }

  // Accounts made before kitchens existed have none, so one is made the first time it is needed.
  async function householdFor(user) {
    const household = await householdRepository.findForUser(user.id);
    if (household) {
      return household;
    }
    return createFor(user);
  }

  async function describe(user) {
    const household = await householdFor(user);
    return {
      name: household.name,
      inviteCode: household.invite_code,
      members: await householdRepository.listMemberEmails(household.id),
    };
  }

  async function join(user, body) {
    const inviteCode = normalizeInviteCode(requireObject(body).inviteCode);
    if (inviteCode === null) {
      throw new ValidationError('Enter an invite code');
    }
    const current = await householdRepository.findForUser(user.id);
    const alreadyMember = current !== null && current.invite_code === inviteCode;
    if (!alreadyMember) {
      await addMember(user.id, await findJoinable(inviteCode));
    }
    return describe(user);
  }

  return { createFor, findJoinable, addMember, householdFor, describe, join };
}

module.exports = { createHouseholdService };
