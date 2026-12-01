// Runs Kitchen Duo against an in-memory database filled with sample recipes.
// Useful for a demo or for trying the app without a Supabase account. Data is lost on exit.
const fs = require('fs');
const path = require('path');
const { newDb } = require('pg-mem');
const { loadConfig } = require('../src/config');
const { createApp } = require('../src/app');

const DEMO_PORT = 3000;
const SCHEMA_PATH = path.join(__dirname, '..', 'db', 'schema.sql');
const SAMPLE_RECIPES_PATH = path.join(__dirname, '..', 'db', 'sample-recipes.json');

async function seed(db) {
  const recipes = JSON.parse(fs.readFileSync(SAMPLE_RECIPES_PATH, 'utf8'));
  for (const recipe of recipes) {
    const saved = await db.query(
      'INSERT INTO recipes (name, servings, instructions) VALUES ($1, $2, $3) RETURNING id',
      [recipe.name, recipe.servings, recipe.instructions]
    );
    for (const ingredient of recipe.ingredients) {
      await db.query(
        'INSERT INTO ingredients (recipe_id, item, amount, unit) VALUES ($1, $2, $3, $4)',
        [saved.rows[0].id, ingredient.item, ingredient.amount, ingredient.unit]
      );
    }
  }
  return recipes.length;
}

async function main() {
  const memoryDb = newDb();
  memoryDb.public.none(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const { Pool } = memoryDb.adapters.createPg();
  const db = new Pool();
  const count = await seed(db);

  const config = loadConfig({
    DATABASE_URL: 'pg-mem://demo',
    ADMIN_KEY: 'demo-admin-key',
    JWT_SECRET: 'demo-jwt-secret',
    PORT: String(DEMO_PORT),
  });
  createApp({ db, config }).listen(config.port, () => {
    console.log(`Demo server with ${count} sample recipes on http://localhost:${config.port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
