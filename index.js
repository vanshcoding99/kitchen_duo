require('dotenv').config({ quiet: true });
const { loadConfig } = require('./src/config');
const { createPool } = require('./src/db');
const { createApp } = require('./src/app');

const config = loadConfig();
const app = createApp({ db: createPool(config.databaseUrl), config });

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
