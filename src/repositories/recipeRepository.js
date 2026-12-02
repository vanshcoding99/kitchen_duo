const { ConflictError } = require('../errors');
const { isUniqueViolation } = require('./postgresErrors');

function createRecipeRepository(db) {
  async function findAll() {
    const result = await db.query('SELECT * FROM recipes ORDER BY id');
    return result.rows;
  }

  async function findById(id) {
    const result = await db.query('SELECT * FROM recipes WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async function findIngredients(recipeId) {
    const result = await db.query(
      'SELECT item, amount, unit FROM ingredients WHERE recipe_id = $1 ORDER BY id',
      [recipeId]
    );
    return result.rows;
  }

  async function create({ name, servings, ingredients, instructions, category, imageUrl }) {
    try {
      const result = await db.query(
        `INSERT INTO recipes (name, servings, ingredients, instructions, category, image_url)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [name, servings, ingredients, instructions, category, imageUrl]
      );
      return result.rows[0];
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError('A recipe with that name already exists');
      }
      throw error;
    }
  }

  async function addIngredient(recipeId, { item, amount, unit }) {
    const result = await db.query(
      'INSERT INTO ingredients (recipe_id, item, amount, unit) VALUES ($1, $2, $3, $4) RETURNING *',
      [recipeId, item, amount, unit]
    );
    return result.rows[0];
  }

  return { findAll, findById, findIngredients, create, addIngredient };
}

module.exports = { createRecipeRepository };
