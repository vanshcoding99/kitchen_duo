const { ValidationError } = require('../errors');
const { normalizeInviteCode } = require('./inviteCode');

const DIGITS_ONLY = /^\d+$/;
// Deliberately simple: one @, no spaces, and a dot in the domain.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireObject(body) {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  return body;
}

function isBlank(value) {
  return typeof value !== 'string' || value.trim() === '';
}

function optionalText(value) {
  if (isBlank(value)) {
    return null;
  }
  return value.trim();
}

function toWholeNumber(value) {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string' && DIGITS_ONLY.test(value)) {
    return Number(value);
  }
  return Number.NaN;
}

function parseId(value, label = 'id') {
  const id = toWholeNumber(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError(`${label} must be a positive whole number`);
  }
  return id;
}

function parseServings(value, limits) {
  const servings = toWholeNumber(value);
  const inRange = Number.isInteger(servings) && servings >= 1 && servings <= limits.maxServings;
  if (!inRange) {
    throw new ValidationError(`Servings must be a whole number from 1 to ${limits.maxServings}`);
  }
  return servings;
}

function optionalWebLink(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    url = null;
  }
  const isWebLink = url !== null && (url.protocol === 'http:' || url.protocol === 'https:');
  if (!isWebLink) {
    throw new ValidationError('Photo link must start with http:// or https://');
  }
  return url.href;
}

function validateRecipeInput(body, limits) {
  const { name, servings, ingredients, instructions, category, imageUrl } = requireObject(body);

  if (isBlank(name)) {
    throw new ValidationError('Recipe name is required');
  }
  const trimmedName = name.trim();
  if (trimmedName.length > limits.maxRecipeNameLength) {
    throw new ValidationError(`Recipe name must be at most ${limits.maxRecipeNameLength} characters`);
  }

  const hasServings = servings !== undefined && servings !== null;
  return {
    name: trimmedName,
    servings: hasServings ? parseServings(servings, limits) : limits.defaultServings,
    ingredients: optionalText(ingredients),
    instructions: optionalText(instructions),
    category: optionalText(category),
    imageUrl: optionalWebLink(imageUrl),
  };
}

function parseAmount(amount) {
  if (amount === undefined || amount === null) {
    return null;
  }
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 0) {
    throw new ValidationError('Amount must be a number of 0 or more');
  }
  return numericAmount;
}

function validateIngredientInput(body) {
  const { item, amount, unit } = requireObject(body);
  if (isBlank(item)) {
    throw new ValidationError('Ingredient item is required');
  }
  return { item: item.trim(), amount: parseAmount(amount), unit: optionalText(unit) };
}

function validateMealPlan(body, limits) {
  const { meals } = requireObject(body);
  if (!Array.isArray(meals) || meals.length === 0) {
    throw new ValidationError('Add at least one meal');
  }
  if (meals.length > limits.maxGroceryMeals) {
    throw new ValidationError(`A grocery list can cover at most ${limits.maxGroceryMeals} meals`);
  }
  return meals.map((meal) => {
    const { recipeId, servings } = requireObject(meal);
    return { recipeId: parseId(recipeId, 'recipeId'), servings: parseServings(servings, limits) };
  });
}

// Links returned by POST /uploads look like /uploads/<uuid>.png
const UPLOADED_PHOTO_PATH = /^\/uploads\/[\w-]+\.(png|jpg|webp)$/;

function parsePhotoUrl(photoUrl) {
  if (photoUrl === undefined || photoUrl === null || photoUrl === '') {
    return null;
  }
  if (typeof photoUrl === 'string' && UPLOADED_PHOTO_PATH.test(photoUrl)) {
    return photoUrl;
  }
  return optionalWebLink(photoUrl);
}

function validateCookInput(body) {
  const { recipeId, photoUrl } = requireObject(body);
  return { recipeId: parseId(recipeId, 'recipeId'), photoUrl: parsePhotoUrl(photoUrl) };
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function validateRegistration(body, limits) {
  const { email, password, inviteCode } = requireObject(body);

  const emailIsValid = typeof email === 'string' && EMAIL_PATTERN.test(email.trim());
  if (!emailIsValid) {
    throw new ValidationError('Enter a valid email address');
  }
  const passwordIsLongEnough = typeof password === 'string' && password.length >= limits.minPasswordLength;
  if (!passwordIsLongEnough) {
    throw new ValidationError(`Password must be at least ${limits.minPasswordLength} characters`);
  }
  return { email: normalizeEmail(email), password, inviteCode: normalizeInviteCode(inviteCode) };
}

function validateLogin(body) {
  const { email, password } = requireObject(body);
  if (isBlank(email) || isBlank(password)) {
    throw new ValidationError('Need an email and a password');
  }
  return { email: normalizeEmail(email), password };
}

module.exports = {
  requireObject,
  isBlank,
  parseId,
  parseServings,
  validateRecipeInput,
  validateIngredientInput,
  validateMealPlan,
  validateCookInput,
  validateRegistration,
  validateLogin,
  normalizeEmail,
};
