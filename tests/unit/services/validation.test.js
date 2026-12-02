const {
  parseId,
  parseServings,
  validateRecipeInput,
  validateIngredientInput,
  validateMealPlan,
  validateCookInput,
  validateRegistration,
  validateLogin,
  normalizeEmail,
} = require('../../../src/services/validation');
const { ValidationError } = require('../../../src/errors');
const { LIMITS } = require('../../../src/config');

describe('parseId', () => {
  test.each([
    ['1', 1],
    ['42', 42],
    [7, 7],
  ])('accepts %p', (input, expected) => {
    expect(parseId(input)).toBe(expected);
  });

  test.each(['0', '-3', '1.5', 'abc', '', '1e3', ' 4', undefined, null, 0, 2.5])('rejects %p', (input) => {
    expect(() => parseId(input)).toThrow(ValidationError);
  });

  test('names the field in the error message', () => {
    expect(() => parseId('x', 'recipeId')).toThrow('recipeId must be a positive whole number');
  });
});

describe('parseServings', () => {
  test('accepts the lowest value, 1', () => {
    expect(parseServings('1', LIMITS)).toBe(1);
  });

  test('accepts the highest value, the configured maximum', () => {
    expect(parseServings(String(LIMITS.maxServings), LIMITS)).toBe(LIMITS.maxServings);
  });

  test.each(['0', String(LIMITS.maxServings + 1), '-1', '2.5', 'six', undefined])('rejects %p', (input) => {
    expect(() => parseServings(input, LIMITS)).toThrow(ValidationError);
  });
});

describe('validateRecipeInput', () => {
  test('trims the name and keeps the other fields', () => {
    const result = validateRecipeInput(
      {
        name: '  Dal Tadka ',
        servings: 4,
        ingredients: 'dal, ghee',
        instructions: 'Boil.',
        category: ' Vegetarian ',
        imageUrl: 'https://example.com/dal.jpg',
      },
      LIMITS
    );
    expect(result).toEqual({
      name: 'Dal Tadka',
      servings: 4,
      ingredients: 'dal, ghee',
      instructions: 'Boil.',
      category: 'Vegetarian',
      imageUrl: 'https://example.com/dal.jpg',
    });
  });

  test('uses the default servings when none are given', () => {
    expect(validateRecipeInput({ name: 'Chai' }, LIMITS).servings).toBe(LIMITS.defaultServings);
  });

  test('stores missing text fields as null', () => {
    const result = validateRecipeInput({ name: 'Chai' }, LIMITS);
    expect(result.ingredients).toBeNull();
    expect(result.instructions).toBeNull();
  });

  test.each([{}, { name: '' }, { name: '   ' }, { name: 42 }])('rejects a missing or blank name %p', (body) => {
    expect(() => validateRecipeInput(body, LIMITS)).toThrow('Recipe name is required');
  });

  test('accepts a name at the length limit and rejects one past it', () => {
    const atLimit = 'a'.repeat(LIMITS.maxRecipeNameLength);
    expect(validateRecipeInput({ name: atLimit }, LIMITS).name).toBe(atLimit);
    expect(() => validateRecipeInput({ name: `${atLimit}a` }, LIMITS)).toThrow(ValidationError);
  });

  test('rejects invalid servings', () => {
    expect(() => validateRecipeInput({ name: 'Chai', servings: 0 }, LIMITS)).toThrow(ValidationError);
  });

  test.each([undefined, null, 'text', []])('rejects a body that is not an object: %p', (body) => {
    expect(() => validateRecipeInput(body, LIMITS)).toThrow('Request body must be a JSON object');
  });
});

describe('validateIngredientInput', () => {
  test('keeps item, amount and unit', () => {
    expect(validateIngredientInput({ item: ' rice ', amount: '1.5', unit: 'cups' })).toEqual({
      item: 'rice',
      amount: 1.5,
      unit: 'cups',
    });
  });

  test('allows an ingredient with no amount or unit', () => {
    expect(validateIngredientInput({ item: 'salt' })).toEqual({ item: 'salt', amount: null, unit: null });
  });

  test('allows an amount of 0', () => {
    expect(validateIngredientInput({ item: 'oil', amount: 0 }).amount).toBe(0);
  });

  test('rejects a missing item', () => {
    expect(() => validateIngredientInput({ amount: 2 })).toThrow('Ingredient item is required');
  });

  test.each(['lots', -1, Number.POSITIVE_INFINITY])('rejects the amount %p', (amount) => {
    expect(() => validateIngredientInput({ item: 'rice', amount })).toThrow('Amount must be a number of 0 or more');
  });
});

describe('normalizeEmail', () => {
  test('lower-cases and trims', () => {
    expect(normalizeEmail('  Vansh@Example.COM ')).toBe('vansh@example.com');
  });
});

describe('validateRegistration', () => {
  test('returns a normalized email and the password', () => {
    expect(validateRegistration({ email: 'A@B.com', password: 'password1' }, LIMITS)).toEqual({
      email: 'a@b.com',
      password: 'password1',
      inviteCode: null,
    });
  });

  test('normalizes an optional invite code', () => {
    const result = validateRegistration({ email: 'a@b.com', password: 'password1', inviteCode: ' abc234 ' }, LIMITS);
    expect(result.inviteCode).toBe('ABC234');
  });

  test('accepts a password exactly at the minimum length', () => {
    const password = 'p'.repeat(LIMITS.minPasswordLength);
    expect(validateRegistration({ email: 'a@b.com', password }, LIMITS).password).toBe(password);
  });

  test('rejects a password one character too short', () => {
    const password = 'p'.repeat(LIMITS.minPasswordLength - 1);
    expect(() => validateRegistration({ email: 'a@b.com', password }, LIMITS)).toThrow(ValidationError);
  });

  test.each(['not-an-email', 'a@b', '@b.com', 'a b@c.com', ''])('rejects the email %p', (email) => {
    expect(() => validateRegistration({ email, password: 'password1' }, LIMITS)).toThrow(ValidationError);
  });

  test('rejects a password that is not text', () => {
    expect(() => validateRegistration({ email: 'a@b.com', password: 12345678 }, LIMITS)).toThrow(ValidationError);
  });
});

describe('validateLogin', () => {
  test('returns a normalized email and the password', () => {
    expect(validateLogin({ email: ' A@B.com', password: 'x' })).toEqual({ email: 'a@b.com', password: 'x' });
  });

  test.each([{}, { email: 'a@b.com' }, { password: 'x' }, { email: '', password: '' }])('rejects %p', (body) => {
    expect(() => validateLogin(body)).toThrow('Need an email and a password');
  });
});

describe('validateMealPlan', () => {
  test('returns recipe ids and servings as numbers', () => {
    expect(validateMealPlan({ meals: [{ recipeId: '3', servings: '4' }] }, LIMITS)).toEqual([
      { recipeId: 3, servings: 4 },
    ]);
  });

  test('accepts the maximum number of meals', () => {
    const meals = Array.from({ length: LIMITS.maxGroceryMeals }, () => ({ recipeId: 1, servings: 2 }));
    expect(validateMealPlan({ meals }, LIMITS)).toHaveLength(LIMITS.maxGroceryMeals);
  });

  test('rejects one meal past the maximum', () => {
    const meals = Array.from({ length: LIMITS.maxGroceryMeals + 1 }, () => ({ recipeId: 1, servings: 2 }));
    expect(() => validateMealPlan({ meals }, LIMITS)).toThrow(ValidationError);
  });

  test.each([{}, { meals: [] }, { meals: 'dal' }])('rejects an empty or missing meal list %p', (body) => {
    expect(() => validateMealPlan(body, LIMITS)).toThrow('Add at least one meal');
  });

  test('rejects a meal with bad servings', () => {
    expect(() => validateMealPlan({ meals: [{ recipeId: 1, servings: 0 }] }, LIMITS)).toThrow(ValidationError);
  });

  test('rejects a meal that is not an object', () => {
    expect(() => validateMealPlan({ meals: [5] }, LIMITS)).toThrow(ValidationError);
  });
});

describe('validateCookInput', () => {
  test('accepts a recipe id and an https photo link', () => {
    expect(validateCookInput({ recipeId: '2', photoUrl: 'https://example.com/dal.jpg' })).toEqual({
      recipeId: 2,
      photoUrl: 'https://example.com/dal.jpg',
    });
  });

  test('allows a cook with no photo', () => {
    expect(validateCookInput({ recipeId: 2 })).toEqual({ recipeId: 2, photoUrl: null });
  });

  test.each(['not a link', 'ftp://example.com/a.jpg', 'javascript:alert(1)'])('rejects the photo link %p', (photoUrl) => {
    expect(() => validateCookInput({ recipeId: 2, photoUrl })).toThrow('Photo link must start with http:// or https://');
  });

  test('rejects a missing recipe id', () => {
    expect(() => validateCookInput({ photoUrl: 'https://example.com/a.jpg' })).toThrow(ValidationError);
  });
});
