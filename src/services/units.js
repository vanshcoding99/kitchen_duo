// US kitchen measures. Factors are millilitres for volume and grams for weight.
const UNITS = Object.freeze([
  { name: 'tsp', family: 'volume', factor: 4.92892, aliases: ['teaspoon', 'teaspoons', 'tsps'] },
  { name: 'tbsp', family: 'volume', factor: 14.78676, aliases: ['tablespoon', 'tablespoons', 'tbs', 'tbsps'] },
  { name: 'cup', family: 'volume', factor: 236.588, aliases: ['cups'] },
  { name: 'ml', family: 'volume', factor: 1, aliases: ['millilitre', 'millilitres', 'milliliter', 'milliliters'] },
  { name: 'l', family: 'volume', factor: 1000, aliases: ['litre', 'litres', 'liter', 'liters'] },
  { name: 'g', family: 'weight', factor: 1, aliases: ['gram', 'grams', 'gr'] },
  { name: 'kg', family: 'weight', factor: 1000, aliases: ['kilogram', 'kilograms', 'kgs'] },
  { name: 'oz', family: 'weight', factor: 28.3495, aliases: ['ounce', 'ounces'] },
  { name: 'lb', family: 'weight', factor: 453.592, aliases: ['lbs', 'pound', 'pounds'] },
]);

const BY_NAME = new Map();
for (const unit of UNITS) {
  for (const spelling of [unit.name, ...unit.aliases]) {
    BY_NAME.set(spelling, unit);
  }
}

// Returns null for units that cannot be converted, such as "pinch" or "clove".
function lookupUnit(text) {
  if (typeof text !== 'string') {
    return null;
  }
  return BY_NAME.get(text.trim().toLowerCase()) || null;
}

function largestUnit(unitNames) {
  return unitNames.map(lookupUnit).reduce((biggest, unit) => (unit.factor > biggest.factor ? unit : biggest));
}

module.exports = { lookupUnit, largestUnit };
