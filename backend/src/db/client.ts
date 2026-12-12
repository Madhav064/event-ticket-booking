import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import pg from 'pg';
import * as schema from './schema.js';

/** A database or an open transaction: repositories work the same with either. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DatabaseConnection {
  db: Database;
  migrate(): Promise<void>;
  close(): Promise<void>;
}

const MIGRATIONS = { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) };

/**
 * Opens PostgreSQL in one of two ways, chosen by the URL:
 *
 * - `postgres://...` connects to a server (production, CI).
 * - anything else is a folder for PGlite, which is PostgreSQL compiled to
 *   WebAssembly. It persists to disk and needs nothing installed, so a fresh
 *   clone runs straight away on the same SQL dialect as production.
 *   `memory://` is used by the tests only.
 */
export function connect(databaseUrl: string): DatabaseConnection {
  return /^postgres(ql)?:\/\//.test(databaseUrl)
    ? connectToServer(databaseUrl)
    : openEmbedded(databaseUrl);
}

function connectToServer(connectionString: string): DatabaseConnection {
  const pool = new pg.Pool({ connectionString });
  const db = drizzlePg(pool, { schema });
  return { db, migrate: () => migratePg(db, MIGRATIONS), close: () => pool.end() };
}

function openEmbedded(location: string): DatabaseConnection {
  if (!location.startsWith('memory://')) mkdirSync(location, { recursive: true });
  const client = new PGlite(location);
  const db = drizzlePglite(client, { schema });
  return { db, migrate: () => migratePglite(db, MIGRATIONS), close: () => client.close() };
}
