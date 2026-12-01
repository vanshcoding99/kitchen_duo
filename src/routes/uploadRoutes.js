const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function createUploadRouter({ uploadService, authService, maxBytes }) {
  const router = express.Router();
  // Log in first, then read the body, so strangers cannot make the server buffer large files.
  const readImage = express.raw({ type: IMAGE_TYPES, limit: maxBytes });

  router.post('/uploads', requireAuth(authService), readImage, async (req, res) => {
    const saved = await uploadService.saveImage(req.body);
    res.status(201).json(saved);
  });

  return router;
}

module.exports = { createUploadRouter };
