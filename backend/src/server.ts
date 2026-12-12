import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connect } from './db/client.js';

const { port, databaseUrl, jwtSecret } = loadConfig(process.env);
const connection = await connect(databaseUrl);
await connection.migrate();

const server = createApp({ db: connection.db, jwtSecret }).listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => void connection.close()));
}
