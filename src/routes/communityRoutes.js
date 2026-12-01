const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createCommunityRouter({ communityService, authService }) {
  const router = express.Router();
  const loggedIn = requireAuth(authService);

  router.get('/leaderboard', async (_req, res) => {
    res.json(await communityService.getLeaderboard());
  });

  router.get('/me/streak', loggedIn, async (req, res) => {
    res.json(await communityService.getStreak(req.user.id));
  });

  router.get('/challenges/current', loggedIn, async (req, res) => {
    res.json(await communityService.getCurrentChallenge(req.user.id));
  });

  return router;
}

module.exports = { createCommunityRouter };
