const express = require('express');
function createRecipeRouter({ recipeService, auditLog, adminOnly }) {
  const router = express.Router();

  router.get('/recipes', async (req, res) => {
    const { recipes, fromCache } = await recipeService.listRecipes(req.query);
    res.set('X-Cache', fromCache ? 'HIT' : 'MISS');
    res.json(recipes);
  });

  router.post('/recipes', adminOnly, async (req, res) => {
    const recipe = await recipeService.addRecipe(req.body);
    await auditLog.record(req.admin.actor, 'recipe.create', recipe.name);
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
    await auditLog.record(req.admin.actor, 'ingredient.add', `${ingredient.item} on recipe ${ingredient.recipe_id}`);
    res.status(201).json(ingredient);
  });

  return router;
}

module.exports = { createRecipeRouter };
