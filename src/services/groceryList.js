const { ValidationError } = require('../errors');
const { LIMITS } = require('../config');

function normalizeText(value) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().toLowerCase();
}

function roundAmount(amount) {
  const precision = 10 ** LIMITS.amountDecimals;
  return Math.round(amount * precision) / precision;
}

function addToLine(line, ingredient, recipeName) {
  if (ingredient.amount !== null && ingredient.amount !== undefined) {
    line.amount = roundAmount((line.amount ?? 0) + Number(ingredient.amount));
  }
  if (!line.recipes.includes(recipeName)) {
    line.recipes.push(recipeName);
  }
}

function assertValidLines(lines) {
  const allValid = lines.every((line) => line.amount === null || (Number.isFinite(line.amount) && line.amount >= 0));
  if (!allValid) {
    throw new Error('Grocery list produced an invalid amount');
  }
}

function buildGroceryList(scaledRecipes) {
  if (!Array.isArray(scaledRecipes) || scaledRecipes.length === 0) {
    throw new ValidationError('A grocery list needs at least one recipe');
  }

  const lines = new Map();
  const recipeNames = [];

  for (const recipe of scaledRecipes) {
    if (!recipeNames.includes(recipe.name)) {
      recipeNames.push(recipe.name);
    }
    for (const ingredient of recipe.ingredients) {
      const item = normalizeText(ingredient.item);
      const unit = normalizeText(ingredient.unit) || null;
      const key = `${item}|${unit}`;
      if (!lines.has(key)) {
        lines.set(key, { item, amount: null, unit, recipes: [] });
      }
      addToLine(lines.get(key), ingredient, recipe.name);
    }
  }

  const items = [...lines.values()].sort((a, b) => a.item.localeCompare(b.item));
  assertValidLines(items);
  return { items, recipes: recipeNames };
}

module.exports = { buildGroceryList };
