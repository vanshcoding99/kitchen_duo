const { ValidationError } = require('../errors');

function readFilter(value, label, maxLength) {
  if (value === undefined) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new ValidationError(`Give ${label} only once`);
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  if (trimmed.length > maxLength) {
    throw new ValidationError(`${label} must be at most ${maxLength} characters`);
  }
  return trimmed;
}

function parseRecipeQuery(query, limits) {
  return {
    search: readFilter(query.search, 'search', limits.maxSearchLength),
    category: readFilter(query.category, 'category', limits.maxSearchLength),
  };
}

function lowerOrEmpty(text) {
  return typeof text === 'string' ? text.toLowerCase() : '';
}

function matchesSearch(recipe, search) {
  const needle = search.toLowerCase();
  return lowerOrEmpty(recipe.name).includes(needle) || lowerOrEmpty(recipe.ingredients).includes(needle);
}

// Filtering happens on the cached list, so a search never costs a database query.
function filterRecipes(recipes, { search, category }) {
  return recipes.filter((recipe) => {
    const searchOk = search === null || matchesSearch(recipe, search);
    const categoryOk = category === null || lowerOrEmpty(recipe.category) === category.toLowerCase();
    return searchOk && categoryOk;
  });
}

function titleCase(text) {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function listCategories(recipes) {
  const names = recipes.map((recipe) => recipe.category).filter((category) => typeof category === 'string');
  const unique = new Set(names.map((name) => titleCase(name.trim())));
  return [...unique].sort();
}

module.exports = { parseRecipeQuery, filterRecipes, listCategories };
