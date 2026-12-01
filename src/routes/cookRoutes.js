const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createCookRouter({ rewardsService, authService }) {
  const router = express.Router();
  const loggedIn = requireAuth(authService);

  router.post('/cooks', loggedIn, async (req, res) => {
    const result = await rewardsService.logCook(req.user.id, req.body);
    res.status(201).json(result);
  });

  router.get('/me/points', loggedIn, async (req, res) => {
    const summary = await rewardsService.getSummary(req.user.id);
    res.json(summary);
  });

  return router;
}

module.exports = { createCookRouter };
