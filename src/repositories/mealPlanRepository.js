function toMeal(row) {
  return { recipeId: row.recipe_id, name: row.name, servings: row.servings };
}

function createMealPlanRepository(db) {
  async function findRange(householdId, firstDate, lastDate) {
    const result = await db.query(
      `SELECT m.plan_date, m.recipe_id, m.servings, r.name
       FROM meal_plans m JOIN recipes r ON r.id = m.recipe_id
       WHERE m.household_id = $1 AND m.plan_date >= $2 AND m.plan_date <= $3
       ORDER BY m.plan_date`,
      [householdId, firstDate, lastDate]
    );
    return result.rows.map((row) => ({ date: row.plan_date, meal: toMeal(row) }));
  }

  async function exists(householdId, date) {
    const result = await db.query('SELECT id FROM meal_plans WHERE household_id = $1 AND plan_date = $2', [
      householdId,
      date,
    ]);
    return result.rows.length > 0;
  }

  async function insert({ householdId, date, recipeId, servings, userId }) {
    await db.query(
      `INSERT INTO meal_plans (household_id, plan_date, recipe_id, servings, added_by)
       VALUES ($1, $2, $3, $4, $5)`,
      [householdId, date, recipeId, servings, userId]
    );
  }

  async function update({ householdId, date, recipeId, servings, userId }) {
    await db.query(
      `UPDATE meal_plans SET recipe_id = $3, servings = $4, added_by = $5
       WHERE household_id = $1 AND plan_date = $2`,
      [householdId, date, recipeId, servings, userId]
    );
  }

  async function remove(householdId, date) {
    const result = await db.query('DELETE FROM meal_plans WHERE household_id = $1 AND plan_date = $2', [
      householdId,
      date,
    ]);
    return result.rowCount > 0;
  }

  return { findRange, exists, insert, update, remove };
}

module.exports = { createMealPlanRepository };
