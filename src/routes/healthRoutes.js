const express = require('express');
const { AppError } = require('../errors');

const SERVICE_UNAVAILABLE = 503;

function createHealthRouter({ db, logger }) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/health/db', async (_req, res) => {
    try {
      const result = await db.query('SELECT NOW() AS time');
      res.json({ database: 'ok', time: result.rows[0].time });
    } catch (error) {
      logger.error(error);
      throw new AppError('Database is not reachable', SERVICE_UNAVAILABLE);
    }
  });

  return router;
}

module.exports = { createHealthRouter };
