const { NotFoundError } = require('../errors');
const { calculateCookPoints, levelForPoints } = require('./rewards');
const { validateCookInput } = require('./validation');

function createRewardsService({ cookRepository, recipeRepository, rewards }) {
  async function getSummary(userId) {
    const { cooks, totalPoints } = await cookRepository.summaryForUser(userId);
    return { totalPoints, cooks, level: levelForPoints(totalPoints, rewards.levels) };
  }

  async function logCook(userId, body) {
    const { recipeId, photoUrl } = validateCookInput(body);
    const recipe = await recipeRepository.findById(recipeId);
    if (!recipe) {
      throw new NotFoundError('Recipe not found');
    }

    const previousCooks = await cookRepository.countForRecipe(userId, recipeId);
    const pointsEarned = calculateCookPoints(
      { hasPhoto: photoUrl !== null, isNewDish: previousCooks === 0 },
      rewards.pointRules
    );
    const cook = await cookRepository.create({ userId, recipeId, photoUrl, points: pointsEarned });
    const { totalPoints, level } = await getSummary(userId);
    return { cook, pointsEarned, totalPoints, level };
  }

  return { logCook, getSummary };
}

module.exports = { createRewardsService };
