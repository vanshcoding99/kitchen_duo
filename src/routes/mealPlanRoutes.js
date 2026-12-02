const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createMealPlanRouter({ mealPlanService, dashboardService, authService }) {
  const router = express.Router();
  const loggedIn = requireAuth(authService);
  router.use('/me/plan', loggedIn);

  router.get('/me/summary', loggedIn, async (req, res) => {
    res.json(await dashboardService.getSummary(req.user, req.query.week));
  });

  router.get('/me/plan', async (req, res) => {
    res.json(await mealPlanService.getWeek(req.user, req.query.week));
  });

  router.get('/me/plan/grocery-list', async (req, res) => {
    res.json(await mealPlanService.groceryListForWeek(req.user, req.query.week));
  });

  router.put('/me/plan/:date', async (req, res) => {
    res.json(await mealPlanService.setDay(req.user, req.params.date, req.body));
  });

  router.delete('/me/plan/:date', async (req, res) => {
    await mealPlanService.clearDay(req.user, req.params.date);
    res.status(204).end();
  });

  return router;
}

module.exports = { createMealPlanRouter };
