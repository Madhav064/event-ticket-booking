import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { DEMO_ADMIN, DEMO_USER, seed } from '../src/db/seed.js';
import { NOW, setupTestApp } from './support/test-app.js';

interface SeededEvent {
  category: string;
  seatsAvailable: number;
  startsAt: string;
}

describe('seed', () => {
  const context = setupTestApp();

  const loginAs = async ({ email, password }: { email: string; password: string }) =>
    (await request(context.app).post('/api/auth/login').send({ email, password })).body;
  const allEvents = async (): Promise<SeededEvent[]> => {
    const { token } = await loginAs(DEMO_USER);
    const response = await request(context.app)
      .get('/api/events/search')
      .auth(token, { type: 'bearer' });
    return response.body;
  };

  it('creates one admin and one regular user who can log in', async () => {
    await seed(context.db, NOW);

    expect((await loginAs(DEMO_ADMIN)).user.role).toBe('admin');
    expect((await loginAs(DEMO_USER)).user.role).toBe('user');
  });

  it('creates events that show every state: on sale, sold out and already started', async () => {
    await seed(context.db, NOW);

    const events = await allEvents();
    const upcoming = events.filter((event) => new Date(event.startsAt) > NOW);
    expect(new Set(events.map((event) => event.category)).size).toBe(5);
    expect(upcoming.length).toBeGreaterThanOrEqual(8);
    expect(upcoming.some((event) => event.seatsAvailable === 0)).toBe(true);
    expect(events.length).toBeGreaterThan(upcoming.length);
  });

  it('changes nothing when run again', async () => {
    await seed(context.db, NOW);
    const before = await allEvents();

    await seed(context.db, NOW);

    expect(await allEvents()).toEqual(before);
  });
});
