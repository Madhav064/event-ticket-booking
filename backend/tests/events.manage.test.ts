import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { concert } from './support/events.js';
import { setupTestApp } from './support/test-app.js';

describe('managing an existing event', () => {
  const context = setupTestApp();
  let adminToken: string;
  let userToken: string;
  let eventId: string;

  const send = (method: 'get' | 'post' | 'put' | 'delete', path: string, token = adminToken) =>
    request(context.app)[method](path).auth(token, { type: 'bearer' });
  const savedEvent = async () =>
    (await send('get', '/api/events/search')).body.find(
      (event: { id: string }) => event.id === eventId,
    );

  beforeEach(async () => {
    adminToken = (await context.signUp('Admin', 'admin')).token;
    userToken = (await context.signUp('Ada')).token;
    eventId = (await send('post', '/api/events').send(concert)).body.id;
  });

  describe('PUT /api/events/:id', () => {
    const update = (body: object, id = eventId, token = adminToken) =>
      send('put', `/api/events/${id}`, token).send(body);

    it('updates the details and keeps the seats', async () => {
      const { seatsAvailable, ...details } = concert;
      const changed = { ...details, name: 'Winter Rock Night', price: 999, category: 'theatre' };

      const response = await update(changed);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ...changed, id: eventId, seatsAvailable });
      expect(await savedEvent()).toEqual(response.body);
    });

    it('leaves fields that were not sent as they are', async () => {
      const response = await update({ venue: 'Jawaharlal Nehru Stadium' });

      expect(response.body).toMatchObject({ ...concert, venue: 'Jawaharlal Nehru Stadium' });
    });

    it('rejects a code that another event uses', async () => {
      await send('post', '/api/events').send({ ...concert, code: 'ROCK-02' });

      const response = await update({ code: 'rock-02' });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_CODE_TAKEN');
      expect((await savedEvent()).code).toBe('ROCK-01');
    });

    it('accepts an event keeping its own code', async () => {
      expect((await update({ code: 'ROCK-01', price: 10 })).status).toBe(200);
    });

    it('refuses to overwrite seats, which could undo bookings made meanwhile', async () => {
      const response = await update({ seatsAvailable: 500 });

      expect(response.status).toBe(400);
      expect(response.body.error.details.seatsAvailable).toEqual([
        'Seats cannot be edited here. Use POST /api/events/:id/add-seats',
      ]);
    });

    it('refuses to move an event into the past', async () => {
      const response = await update({ startsAt: '2030-01-01T00:00:00Z' });

      expect(response.status).toBe(400);
      expect(response.body.error.details).toHaveProperty('startsAt');
    });

    it('still allows fixing a typo once the event has started', async () => {
      context.clock.travelTo('2030-07-01T15:00:00Z');

      const response = await update({ name: 'Monsoon Rock Nite', startsAt: concert.startsAt });

      expect(response.status).toBe(200);
    });

    it.each([
      ['an empty update', {}],
      ['an invalid field', { price: -5 }],
    ])('rejects %s', async (_case, body) => {
      expect((await update(body)).status).toBe(400);
    });

    it('answers 404 for an unknown event and 400 for a malformed id', async () => {
      expect((await update({ price: 1 }, randomUUID())).status).toBe(404);
      expect((await update({ price: 1 }, '42')).status).toBe(400);
    });

    it('refuses a regular user', async () => {
      expect((await update({ price: 1 }, eventId, userToken)).status).toBe(403);
      expect((await savedEvent()).price).toBe(concert.price);
    });
  });

  describe('DELETE /api/events/:id', () => {
    const remove = (id = eventId, token = adminToken) => send('delete', `/api/events/${id}`, token);

    it('removes the event', async () => {
      const response = await remove();

      expect(response.status).toBe(204);
      expect(await savedEvent()).toBeUndefined();
    });

    it('frees the event code for a new event', async () => {
      await remove();

      expect((await send('post', '/api/events').send(concert)).status).toBe(201);
    });

    it('answers 404 for an event that is unknown or already deleted', async () => {
      await remove();

      expect((await remove()).status).toBe(404);
      expect((await remove(randomUUID())).status).toBe(404);
    });

    it('refuses a regular user', async () => {
      expect((await remove(eventId, userToken)).status).toBe(403);
      expect(await savedEvent()).toBeDefined();
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    const addSeats = (body: object, id = eventId, token = adminToken) =>
      send('post', `/api/events/${id}/add-seats`, token).send(body);

    it('adds to the seats available', async () => {
      const response = await addSeats({ seats: 50 });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ...concert, id: eventId, seatsAvailable: 150 });
    });

    it('counts every one of several simultaneous additions', async () => {
      await Promise.all(Array.from({ length: 10 }, () => addSeats({ seats: 5 })));

      expect((await savedEvent()).seatsAvailable).toBe(150);
    });

    it.each([[0], [-5], [2.5], ['50'], [undefined]])('rejects %j seats', async (seats) => {
      const response = await addSeats({ seats });

      expect(response.status).toBe(400);
      expect(response.body.error.details).toHaveProperty('seats');
      expect((await savedEvent()).seatsAvailable).toBe(100);
    });

    it('answers 404 for an unknown event', async () => {
      expect((await addSeats({ seats: 1 }, randomUUID())).status).toBe(404);
    });

    it('refuses a regular user', async () => {
      expect((await addSeats({ seats: 1 }, eventId, userToken)).status).toBe(403);
    });
  });
});
