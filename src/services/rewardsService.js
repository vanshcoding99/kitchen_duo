const { NotFoundError } = require('../errors');
const { calculateCookPoints, levelForPoints } = require('./rewards');
const { challengeProgress } = require('./challenges');
const { parsePage, pageOfHistory } = require('./pointsHistory');
const { validateCookInput } = require('./validation');
const { withTransaction } = require('../repositories/transaction');
const { createCookRepository } = require('../repositories/cookRepository');
const { createChallengeRewardRepository } = require('../repositories/challengeRewardRepository');

function createRewardsService({ db, recipeRepository, rewards, weeklyChallenge, limits, clock = () => new Date() }) {
  const cookRepository = createCookRepository(db);
  const rewardRepository = createChallengeRewardRepository(db);

  async function getSummary(userId) {
    const { cooks, totalPoints: cookPoints } = await cookRepository.summaryForUser(userId);
    const totalPoints = cookPoints + (await rewardRepository.totalForUser(userId));
    return { totalPoints, cooks, level: levelForPoints(totalPoints, rewards.levels) };
  }

  async function awardChallengeBonus(userId, cooks, awards) {
    const { challenge, since, weekStarts } = await weeklyChallenge.current();
    const { completed } = challengeProgress(challenge, await cooks.cooksSince(userId, since));
    if (!completed) {
      return 0;
    }
    const awarded = await awards.award({
      userId,
      weekStart: weekStarts,
      challengeId: String(challenge.id),
      points: rewards.challengeBonus,
      awardedAt: clock(),
    });
    return awarded ? rewards.challengeBonus : 0;
  }

  async function logCook(userId, body) {
    const { recipeId, photoUrl } = validateCookInput(body);
    const recipe = await recipeRepository.findById(recipeId);
    if (!recipe) {
      throw new NotFoundError('Recipe not found');
    }

    // The cook and any bonus it unlocks are saved together, or not at all.
    const saved = await withTransaction(db, async (client) => {
      const cooks = createCookRepository(client);
      const previousCooks = await cooks.countForRecipe(userId, recipeId);
      const pointsEarned = calculateCookPoints(
        { hasPhoto: photoUrl !== null, isNewDish: previousCooks === 0 },
        rewards.pointRules
      );
      const cook = await cooks.create({ userId, recipeId, photoUrl, points: pointsEarned, cookedAt: clock() });
      const challengeBonus = await awardChallengeBonus(userId, cooks, createChallengeRewardRepository(client));
      return { cook, pointsEarned, challengeBonus };
    });
    const { totalPoints, level } = await getSummary(userId);
    return { ...saved, totalPoints, level };
  }

  async function getHistory(userId, pageParam) {
    return pageOfHistory({
      cooks: await cookRepository.historyForUser(userId),
      bonuses: await rewardRepository.historyForUser(userId),
      page: parsePage(pageParam),
      pageSize: limits.historyPageSize,
    });
  }

  return { logCook, getSummary, getHistory };
}

module.exports = { createRewardsService };
