import { mkdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { MIGRATIONS, type DatabaseConnection } from './client.js';
import * as schema from './schema.js';

/** Opens PostgreSQL inside this process, storing its data in the `location` folder. */
export function openEmbedded(location: string): DatabaseConnection {
  if (!location.startsWith('memory://')) mkdirSync(location, { recursive: true });
  const client = new PGlite(location);
  const db = drizzle(client, { schema });
  return { db, migrate: () => migrate(db, MIGRATIONS), close: () => client.close() };
}
