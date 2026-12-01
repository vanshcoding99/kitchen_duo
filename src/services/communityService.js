const { calculateStreak } = require('./streak');
const { weekStart, challengeForWeek, challengeProgress } = require('./challenges');
const { rankEntries } = require('./leaderboard');

function createCommunityService({ cookRepository, challenges, leaderboardSize, clock = () => new Date() }) {
  async function getLeaderboard() {
    const entries = await cookRepository.topCooks(leaderboardSize);
    return rankEntries(entries);
  }

  async function getStreak(userId) {
    const dates = await cookRepository.cookDatesForUser(userId);
    return calculateStreak(dates, clock());
  }

  async function getCurrentChallenge(userId) {
    const now = clock();
    const challenge = challengeForWeek(now, challenges);
    const start = weekStart(now);
    const cooks = await cookRepository.cooksSince(userId, start);
    return {
      id: challenge.id,
      title: challenge.title,
      type: challenge.type,
      weekStarts: start.toISOString().slice(0, 10),
      ...challengeProgress(challenge, cooks),
    };
  }

  return { getLeaderboard, getStreak, getCurrentChallenge };
}

module.exports = { createCommunityService };
