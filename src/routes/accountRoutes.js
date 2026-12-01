const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createAccountRouter({ accountService, authService }) {
  const router = express.Router();

  router.post('/register', async (req, res) => {
    const user = await accountService.register(req.body);
    res.status(201).json(user);
  });

  router.post('/login', async (req, res) => {
    const session = await accountService.login(req.body);
    res.json(session);
  });

  router.get('/me', requireAuth(authService), (req, res) => {
    res.json({ id: req.user.id, email: req.user.email });
  });

  return router;
}

module.exports = { createAccountRouter };
