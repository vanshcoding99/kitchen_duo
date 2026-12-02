// Runs Kitchen Duo against an in-memory database with sample recipes and two demo accounts that
// share a kitchen. Useful for the class demo or for trying the app without Supabase. Data is lost on exit.
const fs = require('fs');
const path = require('path');
const { newDb } = require('pg-mem');
const { loadConfig } = require('../src/config');
const { createApp } = require('../src/app');

const DEMO_PORT = 3000;
const DEMO_PASSWORD = 'kitchenduo1';
const DEMO_ADMIN = 'admin@kitchenduo.test';
const SCHEMA_PATH = path.join(__dirname, '..', 'db', 'schema.sql');
const SAMPLE_RECIPES_PATH = path.join(__dirname, '..', 'db', 'sample-recipes.json');
const DEMO_PHOTO_PATH = path.join(__dirname, '..', 'db', 'demo-photo.png');

function describe({ amount, unit, item }) {
  return [amount, unit, item].filter((part) => part !== null && part !== undefined).join(' ');
}

async function seedRecipes(db) {
  const recipes = JSON.parse(fs.readFileSync(SAMPLE_RECIPES_PATH, 'utf8'));
  for (const recipe of recipes) {
    const saved = await db.query(
      `INSERT INTO recipes (name, servings, instructions, category, ingredients)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [recipe.name, recipe.servings, recipe.instructions, recipe.category, recipe.ingredients.map(describe).join(', ')]
    );
    for (const ingredient of recipe.ingredients) {
      await db.query('INSERT INTO ingredients (recipe_id, item, amount, unit) VALUES ($1, $2, $3, $4)', [
        saved.rows[0].id,
        ingredient.item,
        ingredient.amount,
        ingredient.unit,
      ]);
    }
  }
  return recipes.length;
}

// Goes through the real API, so the demo data is made exactly the way a person would make it.
async function seedPeople(baseUrl) {
  const call = async (route, method, body, token) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const response = await fetch(baseUrl + route, { method, headers, body: JSON.stringify(body) });
    return response.json();
  };
  const signUp = async (email, inviteCode) => {
    const account = await call('/register', 'POST', { email, password: DEMO_PASSWORD, inviteCode });
    const session = await call('/login', 'POST', { email, password: DEMO_PASSWORD });
    return { token: session.token, inviteCode: account.household.inviteCode };
  };

  const vansh = await signUp('vansh@kitchenduo.test');
  const rachel = await signUp('rachel@kitchenduo.test', vansh.inviteCode);
  await signUp(DEMO_ADMIN);

  const week = await call('/me/plan', 'GET', undefined, vansh.token);
  const dinners = [1, 2, 4, 6];
  for (const [index, recipeId] of dinners.entries()) {
    await call(`/me/plan/${week.days[index].date}`, 'PUT', { recipeId, servings: 2 }, vansh.token);
  }
  await call('/cooks', 'POST', { recipeId: 1 }, vansh.token);
  const upload = await fetch(`${baseUrl}/uploads`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${rachel.token}`, 'Content-Type': 'image/png' },
    body: fs.readFileSync(DEMO_PHOTO_PATH),
  });
  const { url } = await upload.json();
  await call('/cooks', 'POST', { recipeId: 2, photoUrl: url }, rachel.token);
  return vansh.inviteCode;
}

async function main() {
  const memoryDb = newDb();
  memoryDb.public.none(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const { Pool } = memoryDb.adapters.createPg();
  const db = new Pool();
  const count = await seedRecipes(db);

  const config = loadConfig({
    DATABASE_URL: 'pg-mem://demo',
    ADMIN_KEY: 'demo-admin-key',
    ADMIN_EMAILS: DEMO_ADMIN,
    JWT_SECRET: 'demo-jwt-secret',
    PORT: String(DEMO_PORT),
  });
  const server = createApp({ db, config }).listen(config.port, async () => {
    const baseUrl = `http://localhost:${server.address().port}`;
    const inviteCode = await seedPeople(baseUrl);
    console.log(`Demo server with ${count} sample recipes on ${baseUrl}`);
    console.log(`Log in as vansh@kitchenduo.test or rachel@kitchenduo.test (kitchen code ${inviteCode})`);
    console.log(`Admin: ${DEMO_ADMIN}. Every demo password is ${DEMO_PASSWORD}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
