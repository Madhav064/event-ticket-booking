import { sql } from 'drizzle-orm';
import type { Express } from 'express';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { createApp } from '../../src/app.js';
import { connect, type DatabaseConnection } from '../../src/db/client.js';

export interface TestContext {
  app: Express;
}

/**
 * Gives a test file the real application on a real PostgreSQL, emptied before
 * every test. Set TEST_DATABASE_URL to use a server instead of embedded PGlite.
 */
export function setupTestApp(): TestContext {
  const context = {} as TestContext;
  let connection: DatabaseConnection;

  beforeAll(async () => {
    connection = connect(process.env.TEST_DATABASE_URL ?? 'memory://');
    await connection.migrate();
    context.app = createApp({ db: connection.db, jwtSecret: 'test-secret' });
  });

  beforeEach(async () => {
    await connection.db.execute(sql`truncate table users cascade`);
  });

  afterAll(() => connection.close());

  return context;
}
