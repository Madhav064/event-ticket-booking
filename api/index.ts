import { createApp } from '../backend/src/app.js';
import { loadConfig } from '../backend/src/config.js';
import { connectToServer } from '../backend/src/db/client.js';

/** Vercel entry point: the same Express app, running as a serverless function. */
const { databaseUrl, jwtSecret } = loadConfig(process.env);

export default createApp({ db: connectToServer(databaseUrl).db, jwtSecret });
