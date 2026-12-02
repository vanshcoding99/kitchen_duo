const { ValidationError } = require('../errors');

const WHOLE_NUMBER = /^\d+$/;

function parsePage(value) {
  if (value === undefined) {
    return 1;
  }
  const page = typeof value === 'string' && WHOLE_NUMBER.test(value) ? Number(value) : 0;
  if (page < 1) {
    throw new ValidationError('page must be a whole number from 1');
  }
  return page;
}

// A person's history is small, so cooks and bonuses are merged here rather than with a SQL UNION.
function pageOfHistory({ cooks, bonuses, page, pageSize }) {
  const all = [
    ...cooks.map((entry) => ({ kind: 'cook', ...entry })),
    ...bonuses.map((entry) => ({ kind: 'challenge', ...entry })),
  ].sort((first, second) => new Date(second.at) - new Date(first.at));
  const start = (page - 1) * pageSize;
  return {
    page,
    pageSize,
    totalEntries: all.length,
    totalPages: Math.ceil(all.length / pageSize),
    entries: all.slice(start, start + pageSize),
  };
}

module.exports = { parsePage, pageOfHistory };
