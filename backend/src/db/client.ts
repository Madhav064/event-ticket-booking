import { fileURLToPath } from 'node:url';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import * as schema from './schema.js';

/** A database or an open transaction: repositories work the same with either. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DatabaseConnection {
  db: Database;
  migrate(): Promise<void>;
  close(): Promise<void>;
}

export const MIGRATIONS = {
  migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)),
};

/**
 * Opens PostgreSQL in one of two ways, chosen by the URL:
 *
 * - `postgres://...` connects to a server (production, CI).
 * - anything else is a folder for PGlite, which is PostgreSQL compiled to
 *   WebAssembly. It persists to disk and needs nothing installed, so a fresh
 *   clone runs straight away on the same SQL dialect as production.
 *   `memory://` is used by the tests only.
 */
export async function connect(databaseUrl: string): Promise<DatabaseConnection> {
  if (/^postgres(ql)?:\/\//.test(databaseUrl)) return connectToServer(databaseUrl);

  // Loaded on demand, so production never pays for the WebAssembly build.
  const { openEmbedded } = await import('./embedded.js');
  return openEmbedded(databaseUrl);
}

/** Connects lazily: no network traffic happens until the first query. */
export function connectToServer(connectionString: string): DatabaseConnection {
  const pool = new pg.Pool({ connectionString });
  const db = drizzle(pool, { schema });
  return { db, migrate: () => migrate(db, MIGRATIONS), close: () => pool.end() };
}
