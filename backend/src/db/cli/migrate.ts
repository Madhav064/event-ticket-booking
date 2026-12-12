import { loadConfig } from '../../config.js';
import { connect } from '../client.js';

const connection = await connect(loadConfig(process.env).databaseUrl);
await connection.migrate();
await connection.close();
console.log('Database is up to date');
