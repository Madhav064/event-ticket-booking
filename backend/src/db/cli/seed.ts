import { loadConfig } from '../../config.js';
import { connect } from '../client.js';
import { DEMO_ADMIN, DEMO_USER, seed } from '../seed.js';

const connection = await connect(loadConfig(process.env).databaseUrl);
await connection.migrate();
await seed(connection.db, new Date());
await connection.close();

console.log('Demo data is ready. Log in with:');
for (const { email, password } of [DEMO_ADMIN, DEMO_USER]) console.log(`  ${email} / ${password}`);
