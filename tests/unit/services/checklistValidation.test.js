const {
  validateChecklist,
  validateChecklistItem,
  validateChecked,
} = require('../../../src/services/checklistValidation');
const { LIMITS } = require('../../../src/config');
const { ValidationError } = require('../../../src/errors');

describe('validateChecklist', () => {
  test('trims the title and every item', () => {
    const result = validateChecklist({ title: '  Shop ', items: [' Rice ', 'Dal'] }, LIMITS);
    expect(result).toEqual({ title: 'Shop', items: ['Rice', 'Dal'] });
  });

  test('rejects a body that is not an object', () => {
    expect(() => validateChecklist([], LIMITS)).toThrow(ValidationError);
  });

  test('rejects a title that is too long', () => {
    const title = 'a'.repeat(LIMITS.maxRecipeNameLength + 1);
    expect(() => validateChecklist({ title, items: ['x'] }, LIMITS)).toThrow(/title/i);
  });

  test('rejects items that are not a list', () => {
    expect(() => validateChecklist({ title: 'x', items: 'rice' }, LIMITS)).toThrow(/at least one item/i);
  });

  test('rejects an item that is too long', () => {
    const items = ['a'.repeat(LIMITS.maxChecklistItemLength + 1)];
    expect(() => validateChecklist({ title: 'x', items }, LIMITS)).toThrow(/characters/i);
  });

  test('rejects an item that is not text', () => {
    expect(() => validateChecklist({ title: 'x', items: [42] }, LIMITS)).toThrow(ValidationError);
  });
});

describe('validateChecklistItem', () => {
  test('returns the trimmed text', () => {
    expect(validateChecklistItem({ text: ' Naan ' }, LIMITS)).toBe('Naan');
  });

  test('rejects missing text', () => {
    expect(() => validateChecklistItem({}, LIMITS)).toThrow(ValidationError);
  });
});

describe('validateChecked', () => {
  test('accepts true and false', () => {
    expect(validateChecked({ checked: true })).toBe(true);
    expect(validateChecked({ checked: false })).toBe(false);
  });

  test('rejects anything else', () => {
    expect(() => validateChecked({ checked: 'true' })).toThrow(ValidationError);
    expect(() => validateChecked({})).toThrow(ValidationError);
  });
});
