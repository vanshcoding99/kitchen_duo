-- Kitchen Duo database schema (PostgreSQL / Supabase).
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS recipes (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  servings INTEGER NOT NULL DEFAULT 2,
  ingredients TEXT,
  instructions TEXT
);

CREATE TABLE IF NOT EXISTS ingredients (
  id SERIAL PRIMARY KEY,
  recipe_id INTEGER NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  amount NUMERIC,
  unit TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cooks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  photo_url TEXT,
  points INTEGER NOT NULL CHECK (points >= 0),
  cooked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
