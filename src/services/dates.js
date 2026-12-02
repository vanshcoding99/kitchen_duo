const { ValidationError } = require('../errors');

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAYS_IN_WEEK = 7;
const WEEKDAY_NAMES = Object.freeze(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);

// Everything works in UTC, so a date never moves a day because of the server's time zone.
function toIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function parseIsoDate(value) {
  const looksRight = typeof value === 'string' && ISO_DATE.test(value);
  // new Date('2026-02-30') rolls over to March 2, so a round trip catches days that do not exist.
  const isRealDay = looksRight && !Number.isNaN(Date.parse(value)) && toIsoDate(new Date(value)) === value;
  if (!isRealDay) {
    throw new ValidationError('Dates must look like 2026-12-07');
  }
  return value;
}

function weekStart(date) {
  const day = new Date(date);
  const daysSinceMonday = (day.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - daysSinceMonday));
}

function weekDates(isoDate) {
  const monday = weekStart(new Date(isoDate));
  return Array.from({ length: DAYS_IN_WEEK }, (_, offset) => {
    const day = new Date(monday);
    day.setUTCDate(monday.getUTCDate() + offset);
    return toIsoDate(day);
  });
}

module.exports = { parseIsoDate, toIsoDate, weekStart, weekDates, WEEKDAY_NAMES };
