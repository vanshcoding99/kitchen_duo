const { ValidationError } = require('../errors');
const { LIMITS } = require('../config');
const { lookupUnit, largestUnit } = require('./units');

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

function addToLine(line, ingredient, unitName, knownUnit, recipeName) {
  line.units.add(unitName);
  if (ingredient.amount !== null && ingredient.amount !== undefined) {
    const amount = Number(ingredient.amount);
    line.hasAmount = true;
    line.sameUnitTotal += amount;
    if (knownUnit !== null) {
      line.baseTotal += amount * knownUnit.factor;
    }
  }
  if (!line.recipes.includes(recipeName)) {
    line.recipes.push(recipeName);
  }
}

// One unit stays as it is; mixed units of one kind are shown in the largest unit that was used.
function finishLine(line) {
  const units = [...line.units];
  let unit = units[0];
  let total = line.sameUnitTotal;
  if (units.length > 1) {
    const largest = largestUnit(units);
    unit = largest.name;
    total = line.baseTotal / largest.factor;
  }
  return { item: line.item, amount: line.hasAmount ? roundAmount(total) : null, unit, recipes: line.recipes };
}

function assertValidLines(lines) {
  const allValid = lines.every((line) => line.amount === null || (Number.isFinite(line.amount) && line.amount >= 0));
  if (!allValid) {
    throw new Error('Grocery list produced an invalid amount');
  }
}

function compareLines(first, second) {
  return first.item.localeCompare(second.item) || String(first.unit).localeCompare(String(second.unit));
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
      const unitText = normalizeText(ingredient.unit) || null;
      const knownUnit = lookupUnit(unitText);
      const unitName = knownUnit === null ? unitText : knownUnit.name;
      // Units that convert into each other share a line; any other unit gets its own.
      const key = knownUnit === null ? `${item}|${unitText}` : `${item}|${knownUnit.family}`;
      if (!lines.has(key)) {
        lines.set(key, { item, units: new Set(), hasAmount: false, sameUnitTotal: 0, baseTotal: 0, recipes: [] });
      }
      addToLine(lines.get(key), ingredient, unitName, knownUnit, recipe.name);
    }
  }

  const items = [...lines.values()].map(finishLine).sort(compareLines);
  assertValidLines(items);
  return { items, recipes: recipeNames };
}

module.exports = { buildGroceryList };
