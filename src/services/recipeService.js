const { NotFoundError } = require('../errors');
const { scaleIngredients } = require('./scaler');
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

  async function listRecipes() {
    const cached = cache.get(RECIPE_LIST_KEY);
    if (cached !== undefined) {
      return { recipes: cached, fromCache: true };
    }
    const recipes = await recipeRepository.findAll();
    cache.set(RECIPE_LIST_KEY, recipes);
    return { recipes, fromCache: false };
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

  async function addIngredient(idParam, body) {
    const recipeId = parseId(idParam);
    const input = validateIngredientInput(body);
    await findRecipeOrThrow(recipeId);
    return recipeRepository.addIngredient(recipeId, input);
  }

  return { listRecipes, addRecipe, getScaledRecipe, addIngredient };
}

module.exports = { createRecipeService };
