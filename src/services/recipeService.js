const { NotFoundError } = require('../errors');
const { scaleIngredients } = require('./scaler');
const { splitSteps } = require('./cookingSteps');
const { parseRecipeQuery, filterRecipes, listCategories } = require('./recipeFilter');
const { parseId, parseServings, validateRecipeInput, validateIngredientInput } = require('./validation');

const RECIPE_LIST_KEY = 'recipes';

function createRecipeService({ recipeRepository, cache, limits }) {
  async function findRecipeOrThrow(id) {
    const recipe = await recipeRepository.findById(id);
    if (!recipe) {
      throw new NotFoundError('Recipe not found');
    }
    return recipe;
  }

  async function loadAll() {
    const cached = cache.get(RECIPE_LIST_KEY);
    if (cached !== undefined) {
      return { recipes: cached, fromCache: true };
    }
    const recipes = await recipeRepository.findAll();
    cache.set(RECIPE_LIST_KEY, recipes);
    return { recipes, fromCache: false };
  }

  async function listRecipes(query = {}) {
    const filters = parseRecipeQuery(query, limits);
    const { recipes, fromCache } = await loadAll();
    return { recipes: filterRecipes(recipes, filters), fromCache };
  }

  async function getCategories() {
    const { recipes } = await loadAll();
    return listCategories(recipes);
  }

  async function getRecipe(idParam) {
    const id = parseId(idParam);
    const recipe = await findRecipeOrThrow(id);
    const ingredients = await recipeRepository.findIngredients(id);
    return { ...recipe, ingredients };
  }

  async function addRecipe(body) {
    const input = validateRecipeInput(body, limits);
    const saved = await recipeRepository.create(input);
    // The list changed, so the next read must come from the database.
    cache.delete(RECIPE_LIST_KEY);
    return saved;
  }

  async function getScaledRecipe(idParam, servingsParam) {
    const id = parseId(idParam);
    const servings = parseServings(servingsParam, limits);
    const recipe = await findRecipeOrThrow(id);
    const ingredients = await recipeRepository.findIngredients(id);

    return {
      name: recipe.name,
      original_servings: recipe.servings,
      servings,
      ingredients: scaleIngredients(ingredients, recipe.servings, servings),
      instructions: recipe.instructions,
    };
  }

  // Cooking mode shows one step at a time, so the method is split into numbered steps.
  async function getCookingGuide(idParam, servingsParam) {
    const servings =
      servingsParam === undefined ? (await findRecipeOrThrow(parseId(idParam))).servings : servingsParam;
    const scaled = await getScaledRecipe(idParam, servings);
    return {
      name: scaled.name,
      servings: scaled.servings,
      ingredients: scaled.ingredients,
      steps: splitSteps(scaled.instructions),
    };
  }

  async function addIngredient(idParam, body) {
    const recipeId = parseId(idParam);
    const input = validateIngredientInput(body);
    await findRecipeOrThrow(recipeId);
    return recipeRepository.addIngredient(recipeId, input);
  }

  return { listRecipes, getCategories, getRecipe, addRecipe, getScaledRecipe, getCookingGuide, addIngredient };
}

module.exports = { createRecipeService };
