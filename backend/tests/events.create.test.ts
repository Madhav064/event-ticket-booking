import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { concert } from './support/events.js';
import { JWT_SECRET, setupTestApp } from './support/test-app.js';

describe('POST /api/events', () => {
  const context = setupTestApp();
  let adminToken: string;

  const create = (body: object, token = adminToken) =>
    request(context.app).post('/api/events').auth(token, { type: 'bearer' }).send(body);

  beforeEach(async () => {
    adminToken = (await context.signUp('Admin', 'admin')).token;
  });

  it('adds an event with every field the brief asks for', async () => {
    const response = await create(concert);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      code: 'ROCK-01',
      name: 'Monsoon Rock Night',
      venue: 'Siri Fort Auditorium, Delhi',
      category: 'concert',
      startsAt: '2030-07-01T14:00:00.000Z',
      price: 1499.5,
      seatsAvailable: 100,
    });
  });

  it('stores event codes in one letter case', async () => {
    const response = await create({ ...concert, code: ' rock-01 ' });

    expect(response.body.code).toBe('ROCK-01');
  });

  it.each(['ROCK-01', 'rock-01'])('rejects %s when ROCK-01 is taken', async (code) => {
    await create(concert);

    const response = await create({ ...concert, code, name: 'Another night' });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'EVENT_CODE_TAKEN',
      message: 'Event code ROCK-01 is already in use',
    });
  });

  it.each([
    ['no code', { code: undefined }, 'code'],
    ['a code with spaces', { code: 'ROCK 01' }, 'code'],
    ['a blank name', { name: ' ' }, 'name'],
    ['a name the database cannot store', { name: 'Rock\u0000Night' }, 'name'],
    ['no venue', { venue: undefined }, 'venue'],
    ['an unknown category', { category: 'wrestling' }, 'category'],
    ['a date that is not a date', { startsAt: 'tomorrow' }, 'startsAt'],
    ['a date without a time zone', { startsAt: '2030-07-01T14:00:00' }, 'startsAt'],
    ['a date in the past', { startsAt: '2030-05-31T12:00:00.000Z' }, 'startsAt'],
    ['a negative price', { price: -1 }, 'price'],
    ['a price with a fraction of a paisa', { price: 10.999 }, 'price'],
    ['a price sent as text', { price: '100' }, 'price'],
    ['negative seats', { seatsAvailable: -1 }, 'seatsAvailable'],
    ['fractional seats', { seatsAvailable: 1.5 }, 'seatsAvailable'],
  ])('rejects %s and names the field', async (_case, change, field) => {
    const response = await create({ ...concert, ...change });

    expect(response.status).toBe(400);
    expect(Object.keys(response.body.error.details)).toEqual([field]);
  });

  it('allows a free event', async () => {
    const response = await create({ ...concert, price: 0 });

    expect(response.status).toBe(201);
    expect(response.body.price).toBe(0);
  });

  describe('access', () => {
    it('refuses a request without a token', async () => {
      const response = await request(context.app).post('/api/events').send(concert);

      expect(response.status).toBe(401);
      expect(response.body.error).toEqual({
        code: 'UNAUTHENTICATED',
        message: 'Log in to continue',
      });
    });

    it.each([
      ['garbage', () => 'not-a-token'],
      ['signed with another secret', () => jwt.sign({ role: 'admin' }, 'other', { subject: 'x' })],
      ['expired', () => jwt.sign({ role: 'admin' }, JWT_SECRET, { subject: 'x', expiresIn: -1 })],
      ['unsigned', () => jwt.sign({ role: 'admin' }, '', { subject: 'x', algorithm: 'none' })],
    ])('refuses a token that is %s', async (_case, token) => {
      const response = await create(concert, token());

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHENTICATED');
    });

    it('refuses a regular user', async () => {
      const { token } = await context.signUp('Ada');

      const response = await create(concert, token);

      expect(response.status).toBe(403);
      expect(response.body.error).toEqual({
        code: 'FORBIDDEN',
        message: 'Only an admin can do this',
      });
    });
  });
});
