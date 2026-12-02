const { challengeForWeek } = require('./challenges');
const { toIsoDate, weekStart } = require('./dates');

// `listChallenges` is async so the list can come from the config or from the database.
function createWeeklyChallenge({ listChallenges, clock }) {
  async function current() {
    const now = clock();
    const since = weekStart(now);
    const challenge = challengeForWeek(now, await listChallenges());
    return { challenge, since, weekStarts: toIsoDate(since) };
  }

  return { current };
}

module.exports = { createWeeklyChallenge };
