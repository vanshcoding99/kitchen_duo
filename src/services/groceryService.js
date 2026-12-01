const { buildGroceryList } = require('./groceryList');
const { validateMealPlan } = require('./validation');

function createGroceryService({ recipeService, limits }) {
  async function buildForMeals(body) {
    const meals = validateMealPlan(body, limits);
    const scaledRecipes = [];
    for (const meal of meals) {
      scaledRecipes.push(await recipeService.getScaledRecipe(meal.recipeId, meal.servings));
    }
    return buildGroceryList(scaledRecipes);
  }

  return { buildForMeals };
}

module.exports = { createGroceryService };
