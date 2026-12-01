const { ValidationError } = require('../errors');
const { LIMITS } = require('../config');

function isPositiveNumber(value) {
  return Number.isFinite(value) && value > 0;
}

function scalingFactor(originalServings, wantedServings) {
  if (!isPositiveNumber(originalServings) || !isPositiveNumber(wantedServings)) {
    throw new ValidationError('Servings must be numbers greater than 0');
  }
  return wantedServings / originalServings;
}

function scaleAmount(amount, factor, decimals = LIMITS.amountDecimals) {
  if (amount === null) {
    return null;
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) {
    throw new ValidationError(`Amount "${amount}" is not a number`);
  }
  const precision = 10 ** decimals;
  return Math.round(numericAmount * factor * precision) / precision;
}

function scaleIngredients(ingredients, originalServings, wantedServings) {
  if (!Array.isArray(ingredients)) {
    throw new ValidationError('Ingredients must be a list');
  }
  const factor = scalingFactor(originalServings, wantedServings);
  return ingredients.map((ingredient) => ({
    item: ingredient.item,
    amount: scaleAmount(ingredient.amount, factor),
    unit: ingredient.unit,
  }));
}

module.exports = { scalingFactor, scaleAmount, scaleIngredients };
