const { calculateStreak } = require('./streak');
const { challengeProgress } = require('./challenges');
const { rankEntries, byPointsThenCooks } = require('./leaderboard');

function createCommunityService({
  cookRepository,
  rewardRepository,
  weeklyChallenge,
  challengeBonus,
  leaderboardSize,
  clock = () => new Date(),
}) {
  // Challenge bonuses are part of a cook's points, so they count on the board too.
  async function getLeaderboard() {
    const bonuses = await rewardRepository.totalsByUser();
    const entries = (await cookRepository.totalsByUser()).map((entry) => ({
      ...entry,
      points: entry.points + (bonuses.get(entry.userId) || 0),
    }));
    return rankEntries(entries.sort(byPointsThenCooks).slice(0, leaderboardSize));
  }

  async function getStreak(userId) {
    const dates = await cookRepository.cookDatesForUser(userId);
    return calculateStreak(dates, clock());
  }

  async function getCurrentChallenge(userId) {
    const { challenge, since, weekStarts } = await weeklyChallenge.current();
    const cooks = await cookRepository.cooksSince(userId, since);
    return {
      id: challenge.id,
      title: challenge.title,
      type: challenge.type,
      weekStarts,
      ...challengeProgress(challenge, cooks),
      bonusPoints: challengeBonus,
      bonusAwarded: await rewardRepository.hasAward(userId, weekStarts),
    };
  }

  return { getLeaderboard, getStreak, getCurrentChallenge };
}

module.exports = { createCommunityService };
