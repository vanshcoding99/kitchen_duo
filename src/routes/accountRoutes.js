const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createAccountRouter({ accountService, householdService, authService, isAdmin }) {
  const router = express.Router();
  const loggedIn = requireAuth(authService);

  router.post('/register', async (req, res) => {
    const user = await accountService.register(req.body);
    res.status(201).json(user);
  });

  router.post('/login', async (req, res) => {
    const session = await accountService.login(req.body);
    res.json(session);
  });

  router.get('/me', loggedIn, (req, res) => {
    res.json({ id: req.user.id, email: req.user.email, isAdmin: isAdmin(req.user.email) });
  });

  router.get('/me/household', loggedIn, async (req, res) => {
    res.json(await householdService.describe(req.user));
  });

  router.post('/me/household/join', loggedIn, async (req, res) => {
    res.json(await householdService.join(req.user, req.body));
  });

  return router;
}

module.exports = { createAccountRouter };
