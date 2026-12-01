const fs = require('fs');
const path = require('path');
const { newDb } = require('pg-mem');

const SCHEMA_PATH = path.join(__dirname, '..', '..', 'db', 'schema.sql');

function createTestPool() {
  const memoryDb = newDb();
  memoryDb.public.none(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const { Pool } = memoryDb.adapters.createPg();
  return new Pool();
}

module.exports = { createTestPool };
