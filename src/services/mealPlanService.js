const { ConflictError, NotFoundError, ValidationError } = require('../errors');
const { parseIsoDate, toIsoDate, weekDates, WEEKDAY_NAMES } = require('./dates');
const { buildGroceryList } = require('./groceryList');
const { parseId, parseServings, requireObject } = require('./validation');

function validatePlannedMeal(body, limits) {
  const { recipeId, servings, replace } = requireObject(body);
  if (replace !== undefined && typeof replace !== 'boolean') {
    throw new ValidationError('replace must be true or false');
  }
  return {
    recipeId: parseId(recipeId, 'recipeId'),
    servings: parseServings(servings, limits),
    confirmedReplace: replace === true,
  };
}

function createMealPlanService({
  mealPlanRepository,
  recipeRepository,
  recipeService,
  householdService,
  limits,
  clock = () => new Date(),
}) {
  function datesForWeek(weekParam) {
    const anyDay = weekParam === undefined ? toIsoDate(clock()) : parseIsoDate(weekParam);
    return weekDates(anyDay);
  }

  async function loadWeek(user, weekParam) {
    const dates = datesForWeek(weekParam);
    const household = await householdService.householdFor(user);
    const planned = await mealPlanRepository.findRange(household.id, dates[0], dates[dates.length - 1]);
    return { dates, planned };
  }

  async function getWeek(user, weekParam) {
    const { dates, planned } = await loadWeek(user, weekParam);
    const mealByDate = new Map(planned.map((entry) => [entry.date, entry.meal]));
    return {
      weekStarts: dates[0],
      days: dates.map((date, index) => ({ date, weekday: WEEKDAY_NAMES[index], meal: mealByDate.get(date) || null })),
    };
  }

  async function setDay(user, dateParam, body) {
    const date = parseIsoDate(dateParam);
    const { recipeId, servings, confirmedReplace } = validatePlannedMeal(body, limits);
    const recipe = await recipeRepository.findById(recipeId);
    if (!recipe) {
      throw new NotFoundError('Recipe not found');
    }

    const household = await householdService.householdFor(user);
    const entry = { householdId: household.id, date, recipeId, servings, userId: user.id };
    const replaced = await mealPlanRepository.exists(household.id, date);
    if (replaced && !confirmedReplace) {
      throw new ConflictError('A dinner is already planned for that day. Send replace: true to swap it.');
    }
    if (replaced) {
      await mealPlanRepository.update(entry);
    } else {
      await mealPlanRepository.insert(entry);
    }
    return { date, meal: { recipeId, name: recipe.name, servings }, replaced };
  }

  async function clearDay(user, dateParam) {
    const date = parseIsoDate(dateParam);
    const household = await householdService.householdFor(user);
    if (!(await mealPlanRepository.remove(household.id, date))) {
      throw new NotFoundError('Nothing is planned for that day');
    }
  }

  // Built from the saved plan every time, so the list always matches the latest plan.
  async function groceryListForWeek(user, weekParam) {
    const { planned } = await loadWeek(user, weekParam);
    if (planned.length === 0) {
      return { items: [], recipes: [] };
    }
    const scaled = [];
    for (const { meal } of planned) {
      scaled.push(await recipeService.getScaledRecipe(meal.recipeId, meal.servings));
    }
    return buildGroceryList(scaled);
  }

  return { getWeek, setDay, clearDay, groceryListForWeek };
}

module.exports = { createMealPlanService };
