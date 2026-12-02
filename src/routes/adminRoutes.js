const express = require('express');

function createAdminRouter({ statsRepository, moderationService, auditLog, adminOnly }) {
  const router = express.Router();
  router.use('/admin', adminOnly);

  router.get('/admin/stats', async (_req, res) => {
    res.json(await statsRepository.countRows());
  });

  router.get('/admin/challenges', async (_req, res) => {
    res.json(await moderationService.listChallenges());
  });

  router.post('/admin/challenges', async (req, res) => {
    res.status(201).json(await moderationService.createChallenge(req.admin.actor, req.body));
  });

  router.patch('/admin/challenges/:id', async (req, res) => {
    res.json(await moderationService.setChallengeActive(req.admin.actor, req.params.id, req.body));
  });

  router.get('/admin/reports', async (_req, res) => {
    res.json(await moderationService.listOpenReports());
  });

  router.post('/admin/reports/:id/resolve', async (req, res) => {
    res.json(await moderationService.resolveReport(req.admin.actor, req.params.id, req.body));
  });

  router.get('/admin/audit-log', async (_req, res) => {
    res.json(await auditLog.recent());
  });

  return router;
}

module.exports = { createAdminRouter };
