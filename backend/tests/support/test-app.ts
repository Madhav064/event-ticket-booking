import { eq, sql } from 'drizzle-orm';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { createApp } from '../../src/app.js';
import { connect, type Database, type DatabaseConnection } from '../../src/db/client.js';
import { users, type UserRole } from '../../src/db/schema.js';

export const JWT_SECRET = 'test-secret';

/** The moment every test starts at, so "past" and "upcoming" never depend on the real date. */
export const NOW = new Date('2030-06-01T12:00:00.000Z');

/** Moves the application's clock, e.g. `travelTo('2030-06-02T00:00:00Z')`. */
class TestClock {
  private current = NOW;
  now = () => this.current;
  travelTo = (moment: string | Date) => {
    this.current = new Date(moment);
  };
}

export class TestContext {
  app!: Express;
  db!: Database;
  readonly clock = new TestClock();

  /** Registers someone through the API and returns their token and id. */
  async signUp(name: string, role: UserRole = 'user'): Promise<{ id: string; token: string }> {
    const email = `${name.toLowerCase()}@example.com`;
    const password = 'correct-horse-battery';
    const registered = await request(this.app)
      .post('/api/auth/register')
      .send({ name, email, password });
    if (role === 'user') return { id: registered.body.user.id, token: registered.body.token };

    // Nobody can become an admin through the API, so promote them in the database.
    await this.db.update(users).set({ role }).where(eq(users.email, email));
    const loggedIn = await request(this.app).post('/api/auth/login').send({ email, password });
    return { id: loggedIn.body.user.id, token: loggedIn.body.token };
  }
}

/**
 * Gives a test file the real application on a real PostgreSQL, emptied before
 * every test. Set TEST_DATABASE_URL to use a server instead of embedded PGlite.
 */
export function setupTestApp(): TestContext {
  const context = new TestContext();
  let connection: DatabaseConnection;

  beforeAll(async () => {
    connection = await connect(process.env.TEST_DATABASE_URL || 'memory://');
    await connection.migrate();
    context.db = connection.db;
    context.app = createApp({ db: connection.db, jwtSecret: JWT_SECRET, now: context.clock.now });
  });

  beforeEach(async () => {
    context.clock.travelTo(NOW);
    await connection.db.execute(sql`truncate table users, events, bookings`);
  });

  afterAll(() => connection.close());

  return context;
}
