const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SOURCE_DIRS = ['src', 'scripts'];
const ROOT_FILES = ['index.js', 'seed.js'];

// Values only used to prove the app can be assembled; nothing connects anywhere.
const BUILD_CHECK_ENV = {
  DATABASE_URL: 'postgres://build-check/none',
  ADMIN_KEY: 'build-check',
  JWT_SECRET: 'build-check',
};

function listJsFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return listJsFiles(fullPath);
    }
    return entry.name.endsWith('.js') ? [fullPath] : [];
  });
}

function checkSyntax(files) {
  for (const file of files) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  }
  console.log(`  Syntax OK in ${files.length} files`);
}

function checkAppAssembles() {
  const { loadConfig } = require('../src/config');
  const { createApp } = require('../src/app');
  const fakeDb = { query: async () => ({ rows: [] }) };
  const app = createApp({ db: fakeDb, config: loadConfig(BUILD_CHECK_ENV) });
  if (typeof app !== 'function') {
    throw new Error('createApp did not return an Express app');
  }
  console.log('  Express app assembles with all routes');
}

function main() {
  console.log('== BUILD STAGE ==');
  const files = [
    ...ROOT_FILES.map((file) => path.join(ROOT, file)),
    ...SOURCE_DIRS.flatMap((dir) => listJsFiles(path.join(ROOT, dir))),
  ];
  checkSyntax(files);
  checkAppAssembles();
  console.log('Build passed.');
}

main();
