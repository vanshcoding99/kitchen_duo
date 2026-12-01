// Matches "1 1/2", "1/2", "1.5", ".5" or "2" at the start of a measure, then the rest.
const MEASURE_PATTERN = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)\s*(.*)$/;

function parseNumber(numberText) {
  if (!numberText.includes('/')) {
    return Number(numberText);
  }
  const pieces = numberText.split(/\s+/);
  const [top, bottom] = pieces[pieces.length - 1].split('/').map(Number);
  const whole = pieces.length === 2 ? Number(pieces[0]) : 0;
  return whole + top / bottom;
}

function parseMeasure(text) {
  const clean = (text || '').trim().toLowerCase();
  if (clean === '') {
    return { amount: null, unit: null };
  }

  const match = clean.match(MEASURE_PATTERN);
  if (!match) {
    return { amount: null, unit: clean };
  }

  const rest = match[2] || null;
  const isRange = rest !== null && rest.startsWith('-');
  const amount = parseNumber(match[1]);
  if (isRange || !Number.isFinite(amount)) {
    return { amount: null, unit: clean };
  }

  return { amount, unit: rest };
}

function describeIngredient({ amount, unit, item }) {
  return [amount, unit, item]
    .filter((part) => part !== null && part !== undefined && part !== '')
    .join(' ');
}

module.exports = { parseMeasure, describeIngredient };
