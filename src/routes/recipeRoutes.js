const express = require('express');
const { requireAdminKey } = require('../middleware/requireAdminKey');

function createRecipeRouter({ recipeService, adminKey }) {
  const router = express.Router();
  const adminOnly = requireAdminKey(adminKey);

  router.get('/recipes', async (req, res) => {
    const { recipes, fromCache } = await recipeService.listRecipes(req.query);
    res.set('X-Cache', fromCache ? 'HIT' : 'MISS');
    res.json(recipes);
  });

  router.post('/recipes', adminOnly, async (req, res) => {
    const recipe = await recipeService.addRecipe(req.body);
    res.status(201).json(recipe);
  });

  // Registered before /recipes/:id so "categories" is not read as a recipe id.
  router.get('/recipes/categories', async (_req, res) => {
    res.json(await recipeService.getCategories());
  });

  router.get('/recipes/:id', async (req, res) => {
    res.json(await recipeService.getRecipe(req.params.id));
  });

  router.get('/recipes/:id/scaled', async (req, res) => {
    const scaled = await recipeService.getScaledRecipe(req.params.id, req.query.servings);
    res.json(scaled);
  });

  router.get('/recipes/:id/cook', async (req, res) => {
    res.json(await recipeService.getCookingGuide(req.params.id, req.query.servings));
  });

  router.post('/recipes/:id/ingredients', adminOnly, async (req, res) => {
    const ingredient = await recipeService.addIngredient(req.params.id, req.body);
    res.status(201).json(ingredient);
  });

  return router;
}

module.exports = { createRecipeRouter };
