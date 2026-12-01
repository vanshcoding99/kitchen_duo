const MS_PER_DAY = 24 * 60 * 60 * 1000;

function dayNumber(date) {
  return Math.floor(new Date(date).getTime() / MS_PER_DAY);
}

function uniqueSortedDays(dates) {
  return [...new Set(dates.map(dayNumber))].sort((first, second) => first - second);
}

// Days are counted in UTC so the result does not depend on the server's time zone.
function calculateStreak(dates, today) {
  const days = uniqueSortedDays(dates);
  if (days.length === 0) {
    return { current: 0, longest: 0 };
  }

  let longest = 1;
  let run = 1;
  for (let index = 1; index < days.length; index += 1) {
    run = days[index] === days[index - 1] + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  // `run` is now the streak that ends on the most recent cook day.
  const lastDay = days[days.length - 1];
  const streakIsAlive = dayNumber(today) - lastDay <= 1;
  return { current: streakIsAlive ? run : 0, longest };
}

module.exports = { calculateStreak };
