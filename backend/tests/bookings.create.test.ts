import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { concert } from './support/events.js';
import { setupTestApp } from './support/test-app.js';

describe('POST /api/events/:id/book', () => {
  const context = setupTestApp();
  let adminToken: string;
  let userToken: string;
  let eventId: string;

  const addEvent = async (change: object = {}) => {
    const response = await request(context.app)
      .post('/api/events')
      .auth(adminToken, { type: 'bearer' })
      .send({ ...concert, ...change });
    return response.body.id as string;
  };
  const book = (body: object, id = eventId) =>
    request(context.app)
      .post(`/api/events/${id}/book`)
      .auth(userToken, { type: 'bearer' })
      .send(body);
  const seatsLeft = async () => {
    const response = await request(context.app)
      .get('/api/events/search?name=rock')
      .auth(userToken, { type: 'bearer' });
    return response.body[0].seatsAvailable as number;
  };

  beforeEach(async () => {
    adminToken = (await context.signUp('Admin', 'admin')).token;
    userToken = (await context.signUp('Ada')).token;
    eventId = await addEvent();
  });

  it('records the booking with its event, tickets, total, time and status', async () => {
    const response = await book({ tickets: 3 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      event: { ...concert, id: eventId, seatsAvailable: 97 },
      tickets: 3,
      totalPrice: 4498.5,
      bookedAt: '2030-06-01T12:00:00.000Z',
      status: 'confirmed',
    });
  });

  it('takes the tickets out of the seats available', async () => {
    await book({ tickets: 3 });

    expect(await seatsLeft()).toBe(97);
  });

  it('can sell the very last seat, then reports the event as sold out', async () => {
    expect((await book({ tickets: 100 })).status).toBe(201);
    expect(await seatsLeft()).toBe(0);

    const response = await book({ tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'NOT_ENOUGH_SEATS',
      message: 'This event is sold out',
    });
  });

  it('rejects more tickets than there are seats and leaves the seats alone', async () => {
    const response = await book({ tickets: 101 });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'NOT_ENOUGH_SEATS',
      message: 'Only 100 seats are left',
    });
    expect(await seatsLeft()).toBe(100);
  });

  it.each([[0], [-1], [1.5], ['2'], [null], [undefined]])(
    'rejects %j as a number of tickets and leaves the seats alone',
    async (tickets) => {
      const response = await book({ tickets });

      expect(response.status).toBe(400);
      expect(response.body.error.details).toHaveProperty('tickets');
      expect(await seatsLeft()).toBe(100);
    },
  );

  it('refuses an event from the moment it starts', async () => {
    context.clock.travelTo(concert.startsAt);

    const response = await book({ tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'EVENT_STARTED',
      message: 'This event has already started',
    });
    expect(await seatsLeft()).toBe(100);
  });

  it('answers 404 for an event that does not exist', async () => {
    expect((await book({ tickets: 1 }, randomUUID())).status).toBe(404);
  });

  it('requires a login', async () => {
    const response = await request(context.app)
      .post(`/api/events/${eventId}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
  });

  it('never oversells when many people book at the same moment', async () => {
    const popular = await addEvent({ code: 'ROCK-02', name: 'A Rock Rush', seatsAvailable: 10 });

    const responses = await Promise.all(
      Array.from({ length: 25 }, () => book({ tickets: 1 }, popular)),
    );

    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(10);
    expect(statuses.filter((status) => status === 409)).toHaveLength(15);
  });
});
