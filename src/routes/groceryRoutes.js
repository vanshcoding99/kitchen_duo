const express = require('express');

function createGroceryRouter({ groceryService }) {
  const router = express.Router();

  router.post('/grocery-list', async (req, res) => {
    const groceryList = await groceryService.buildForMeals(req.body);
    res.json(groceryList);
  });

  return router;
}

module.exports = { createGroceryRouter };
