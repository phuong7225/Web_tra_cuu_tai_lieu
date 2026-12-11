const env = require('./config/env');
const { initDatabase } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  const db = await initDatabase({
    dbClient: env.dbClient,
    dbPath: env.dbPath,
    mysql: env.mysql,
  });

  const app = createApp(db);
  app.listen(env.port, () => {
    console.log(`OPAC Library Backend (${db.client}) running at http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
