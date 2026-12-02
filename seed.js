require('dotenv').config({ quiet: true });
const { createPool } = require('./src/db');
const { parseMeasure, describeIngredient } = require('./src/services/measure');

const MEALDB_SEARCH_URL = 'https://www.themealdb.com/api/json/v1/1/search.php?f=';
const MEALDB_MAX_INGREDIENTS = 20;
const SEEDED_SERVINGS = 4;

function ingredientsFromMeal(meal) {
  const ingredients = [];
  for (let index = 1; index <= MEALDB_MAX_INGREDIENTS; index++) {
    const item = (meal[`strIngredient${index}`] || '').trim();
    if (item) {
      ingredients.push({ item, ...parseMeasure(meal[`strMeasure${index}`]) });
    }
  }
  return ingredients;
}

async function seedMeal(pool, meal) {
  const exists = await pool.query('SELECT id FROM recipes WHERE name = $1', [meal.strMeal]);
  if (exists.rows.length > 0) {
    return false;
  }

  const ingredients = ingredientsFromMeal(meal);
  const summary = ingredients.map(describeIngredient).join(', ');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const recipe = await client.query(
      `INSERT INTO recipes (name, servings, ingredients, instructions, category, image_url)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [meal.strMeal, SEEDED_SERVINGS, summary, meal.strInstructions, meal.strCategory || null, meal.strMealThumb || null]
    );
    for (const ingredient of ingredients) {
      await client.query(
        'INSERT INTO ingredients (recipe_id, item, amount, unit) VALUES ($1, $2, $3, $4)',
        [recipe.rows[0].id, ingredient.item, ingredient.amount, ingredient.unit]
      );
    }
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function main() {
  const pool = createPool(process.env.DATABASE_URL);
  let added = 0;
  let skipped = 0;

  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    const response = await fetch(MEALDB_SEARCH_URL + letter);
    const data = await response.json();
    for (const meal of data.meals || []) {
      const wasAdded = await seedMeal(pool, meal);
      if (wasAdded) {
        added++;
      } else {
        skipped++;
      }
    }
    console.log(`Letter ${letter} done. Added so far: ${added}`);
  }

  console.log(`Finished. Added ${added} recipes, skipped ${skipped} that already existed.`);
  await pool.end();
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { ingredientsFromMeal, seedMeal };
