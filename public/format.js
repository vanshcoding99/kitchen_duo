export function describeIngredient({ amount, unit, item }) {
  return [amount, unit, item]
    .filter((part) => part !== null && part !== undefined && part !== '')
    .join(' ');
}
