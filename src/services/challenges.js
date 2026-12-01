const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_WEEK = 7 * MS_PER_DAY;
// A Monday, used to count whole weeks so each week gets the next challenge in the list.
const FIRST_MONDAY = Date.UTC(1970, 0, 5);

function weekStart(date) {
  const day = new Date(date);
  const daysSinceMonday = (day.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - daysSinceMonday));
}

function challengeForWeek(date, challenges) {
  const weeksSinceStart = Math.round((weekStart(date).getTime() - FIRST_MONDAY) / MS_PER_WEEK);
  return challenges[weeksSinceStart % challenges.length];
}

const MEASURES = Object.freeze({
  cooks: (cooks) => cooks.length,
  distinctDishes: (cooks) => new Set(cooks.map((cook) => cook.recipe_id)).size,
  points: (cooks) => cooks.reduce((total, cook) => total + cook.points, 0),
});

function challengeProgress(challenge, cooks) {
  const measure = MEASURES[challenge.type];
  if (!measure) {
    throw new Error(`Unknown challenge type: ${challenge.type}`);
  }
  const progress = measure(cooks);
  return { progress, target: challenge.target, completed: progress >= challenge.target };
}

module.exports = { weekStart, challengeForWeek, challengeProgress };
