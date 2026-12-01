const express = require('express');
const { requireAdminKey } = require('../middleware/requireAdminKey');

function createAdminRouter({ statsRepository, adminKey }) {
  const router = express.Router();

  router.get('/admin/stats', requireAdminKey(adminKey), async (_req, res) => {
    res.json(await statsRepository.countRows());
  });

  return router;
}

module.exports = { createAdminRouter };
