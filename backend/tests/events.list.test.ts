import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { concert } from './support/events.js';
import { setupTestApp } from './support/test-app.js';

interface Listed {
  name: string;
}

describe('reading events', () => {
  const context = setupTestApp();
  let userToken: string;

  const get = (path: string, token = userToken) =>
    request(context.app).get(path).auth(token, { type: 'bearer' });
  const names = (response: request.Response) => response.body.map((event: Listed) => event.name);

  beforeEach(async () => {
    const admin = await context.signUp('Admin', 'admin');
    userToken = (await context.signUp('Ada')).token;

    const programme = [
      { ...concert },
      {
        code: 'CONF-01',
        name: 'JSConf India',
        venue: 'Bangalore Palace',
        category: 'conference',
        startsAt: '2030-06-20T03:30:00.000Z',
        price: 5000,
        seatsAvailable: 300,
      },
      {
        code: 'PLAY-01',
        name: 'Hamlet',
        venue: 'Prithvi Theatre, Mumbai',
        category: 'theatre',
        startsAt: '2030-06-10T13:30:00.000Z',
        price: 750,
        seatsAvailable: 40,
      },
    ];
    for (const event of programme) {
      await request(context.app)
        .post('/api/events')
        .auth(admin.token, { type: 'bearer' })
        .send(event)
        .expect(201);
    }
  });

  describe('GET /api/events', () => {
    it('lists upcoming events, soonest first', async () => {
      const response = await get('/api/events');

      expect(response.status).toBe(200);
      expect(names(response)).toEqual(['Hamlet', 'JSConf India', 'Monsoon Rock Night']);
      expect(response.body[0]).toMatchObject({ code: 'PLAY-01', price: 750, seatsAvailable: 40 });
    });

    it('leaves out events that have started', async () => {
      context.clock.travelTo('2030-06-10T13:30:00.000Z');

      expect(names(await get('/api/events'))).toEqual(['JSConf India', 'Monsoon Rock Night']);
    });

    it('requires a login', async () => {
      const response = await request(context.app).get('/api/events');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/events/search', () => {
    it.each([
      ['part of the name, in any letter case', 'name=rock', ['Monsoon Rock Night']],
      ['part of the venue', 'venue=mumbai', ['Hamlet']],
      ['category', 'category=conference', ['JSConf India']],
      ['earliest date', 'from=2030-06-20T03:30:00Z', ['JSConf India', 'Monsoon Rock Night']],
      ['latest date', 'to=2030-06-20T03:30:00Z', ['Hamlet', 'JSConf India']],
      ['lowest price', 'minPrice=1499.5', ['JSConf India', 'Monsoon Rock Night']],
      ['highest price', 'maxPrice=1499.5', ['Hamlet', 'Monsoon Rock Night']],
      [
        'several filters at once',
        'from=2030-06-15T00:00:00Z&maxPrice=2000&category=concert',
        ['Monsoon Rock Night'],
      ],
    ])('filters by %s', async (_case, query, expected) => {
      const response = await get(`/api/events/search?${query}`);

      expect(response.status).toBe(200);
      expect(names(response)).toEqual(expected);
    });

    it('returns an empty list when nothing matches', async () => {
      expect((await get('/api/events/search?name=opera')).body).toEqual([]);
    });

    it('ignores filters that were left blank', async () => {
      const response = await get('/api/events/search?name=&category=&from=&minPrice=');

      expect(names(response)).toHaveLength(3);
    });

    it('accepts a highest price beyond what any event can cost', async () => {
      expect(names(await get('/api/events/search?maxPrice=999999999999'))).toHaveLength(3);
    });

    it.each(['%25', '_'])('treats the wildcard %s as ordinary text', async (character) => {
      expect((await get(`/api/events/search?name=${character}`)).body).toEqual([]);
    });

    it('also finds past events, which the upcoming list leaves out', async () => {
      context.clock.travelTo('2030-06-15T00:00:00Z');

      expect(names(await get('/api/events/search?name=hamlet'))).toEqual(['Hamlet']);
    });

    it.each([
      ['an unknown category', 'category=wrestling', 'category'],
      ['a price that is not a number', 'minPrice=cheap', 'minPrice'],
      ['a date that is not a date', 'from=soon', 'from'],
      ['a price range that is back to front', 'minPrice=500&maxPrice=100', 'minPrice'],
      [
        'a date range that is back to front',
        'from=2030-07-01T00:00:00Z&to=2030-06-01T00:00:00Z',
        'from',
      ],
      ['a repeated filter', 'name=a&name=b', 'name'],
      ['text the database cannot compare', 'venue=%00', 'venue'],
    ])('rejects %s', async (_case, query, field) => {
      const response = await get(`/api/events/search?${query}`);

      expect(response.status).toBe(400);
      expect(Object.keys(response.body.error.details)).toEqual([field]);
    });
  });
});
