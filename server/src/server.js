const env = require('./config/env');
const { initDatabase } = require('./config/db');
const { createApp } = require('./app');

const db = initDatabase(env.dbPath);
const app = createApp(db);

app.listen(env.port, () => {
  console.log(`OPAC Library Backend running at http://localhost:${env.port}`);
});

