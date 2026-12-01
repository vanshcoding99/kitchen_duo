const express = require('express');
const { requireAuth } = require('../middleware/requireAuth');

// Creating a list needs a login. After that the share code is the key: anyone who has it
// can read the list and tick items, so a household can shop from one list on two phones.
function createChecklistRouter({ checklistService, authService }) {
  const router = express.Router();

  router.post('/checklists', requireAuth(authService), async (req, res) => {
    const list = await checklistService.createChecklist(req.user.id, req.body);
    res.status(201).json(list);
  });

  router.get('/checklists/:code', async (req, res) => {
    res.json(await checklistService.getChecklist(req.params.code));
  });

  router.post('/checklists/:code/items', async (req, res) => {
    const item = await checklistService.addItem(req.params.code, req.body);
    res.status(201).json(item);
  });

  router.patch('/checklists/:code/items/:itemId', async (req, res) => {
    res.json(await checklistService.setItemChecked(req.params.code, req.params.itemId, req.body));
  });

  return router;
}

module.exports = { createChecklistRouter };
