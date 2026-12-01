const { ValidationError } = require('../errors');
const { requireObject, isBlank } = require('./validation');

function parseItemText(text, limits) {
  if (isBlank(text)) {
    throw new ValidationError('Checklist items cannot be blank');
  }
  const trimmed = text.trim();
  if (trimmed.length > limits.maxChecklistItemLength) {
    throw new ValidationError(`Checklist items must be at most ${limits.maxChecklistItemLength} characters`);
  }
  return trimmed;
}

function validateChecklist(body, limits) {
  const { title, items } = requireObject(body);

  if (isBlank(title)) {
    throw new ValidationError('Checklist title is required');
  }
  const trimmedTitle = title.trim();
  if (trimmedTitle.length > limits.maxRecipeNameLength) {
    throw new ValidationError(`Checklist title must be at most ${limits.maxRecipeNameLength} characters`);
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError('Add at least one item');
  }
  if (items.length > limits.maxChecklistItems) {
    throw new ValidationError(`A checklist can hold at most ${limits.maxChecklistItems} items`);
  }
  return { title: trimmedTitle, items: items.map((item) => parseItemText(item, limits)) };
}

function validateChecklistItem(body, limits) {
  return parseItemText(requireObject(body).text, limits);
}

function validateChecked(body) {
  const { checked } = requireObject(body);
  if (typeof checked !== 'boolean') {
    throw new ValidationError('checked must be true or false');
  }
  return checked;
}

module.exports = { validateChecklist, validateChecklistItem, validateChecked };
