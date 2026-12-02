const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

function createPhotoRouter({ moderationService, authService }) {
  const router = express.Router();

  router.get('/cooks/recent', async (_req, res) => {
    res.json(await moderationService.recentPhotos());
  });

  router.post('/cooks/:id/report', requireAuth(authService), async (req, res) => {
    res.status(201).json(await moderationService.reportPhoto(req.user, req.params.id, req.body));
  });

  return router;
}

module.exports = { createPhotoRouter };
