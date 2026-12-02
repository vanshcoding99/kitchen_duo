const { toIsoDate } = require('./dates');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function createDashboardService({
  mealPlanService,
  communityService,
  householdService,
  cookRepository,
  clock = () => new Date(),
}) {
  async function cooksInWeek(userId, weekStarts) {
    const start = new Date(`${weekStarts}T00:00:00Z`);
    const end = new Date(start.getTime() + 7 * MS_PER_DAY);
    const since = await cookRepository.cooksSince(userId, start);
    return since.filter((cook) => new Date(cook.cooked_at) < end);
  }

  // One call gives the dashboard everything it shows, so the page needs a single request.
  async function getSummary(user, weekParam) {
    const week = await mealPlanService.getWeek(user, weekParam);
    const kitchen = await householdService.describe(user);
    const cooks = await cooksInWeek(user.id, week.weekStarts);
    return {
      today: toIsoDate(clock()),
      weekStarts: week.weekStarts,
      kitchen: { name: kitchen.name, members: kitchen.members.length },
      days: week.days,
      plannedDinners: week.days.filter((day) => day.meal !== null).length,
      cooksThisWeek: cooks.length,
      pointsThisWeek: cooks.reduce((total, cook) => total + cook.points, 0),
      streak: await communityService.getStreak(user.id),
      challenge: await communityService.getCurrentChallenge(user.id),
    };
  }

  return { getSummary };
}

module.exports = { createDashboardService };
