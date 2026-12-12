import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { concert } from './support/events.js';
import { setupTestApp } from './support/test-app.js';

describe('managing bookings', () => {
  const context = setupTestApp();
  let adminToken: string;
  let adaToken: string;
  let bobToken: string;
  let eventId: string;

  const send = (method: 'get' | 'post' | 'put' | 'delete', path: string, token: string) =>
    request(context.app)[method](path).auth(token, { type: 'bearer' });
  const book = async (tickets: number, token = adaToken, id = eventId) =>
    (await send('post', `/api/events/${id}/book`, token).send({ tickets }).expect(201)).body;
  const cancel = (bookingId: string, token = adaToken) =>
    send('post', `/api/bookings/${bookingId}/cancel`, token);
  const myBookings = async (token = adaToken) =>
    (await send('get', '/api/bookings/me', token)).body;
  const seatsLeft = async () =>
    (await send('get', '/api/events/search?name=rock', adaToken)).body[0].seatsAvailable;

  beforeEach(async () => {
    adminToken = (await context.signUp('Admin', 'admin')).token;
    adaToken = (await context.signUp('Ada')).token;
    bobToken = (await context.signUp('Bob')).token;
    eventId = (await send('post', '/api/events', adminToken).send(concert)).body.id;
  });

  describe('GET /api/bookings/me', () => {
    it("lists only the caller's bookings, newest first", async () => {
      const first = await book(1);
      context.clock.travelTo('2030-06-02T00:00:00Z');
      const second = await book(2);
      await book(5, bobToken);

      const response = await send('get', '/api/bookings/me', adaToken);

      expect(response.status).toBe(200);
      expect(response.body.map((booking: { id: string }) => booking.id)).toEqual([
        second.id,
        first.id,
      ]);
      expect(response.body[0]).toMatchObject({
        tickets: 2,
        totalPrice: 2999,
        status: 'confirmed',
        event: { id: eventId, name: concert.name },
      });
    });

    it('keeps the price paid when the event price changes later', async () => {
      await book(2);
      await send('put', `/api/events/${eventId}`, adminToken).send({ price: 9999 }).expect(200);

      expect((await myBookings())[0].totalPrice).toBe(2999);
      expect((await book(1)).totalPrice).toBe(9999);
    });

    it('is empty for someone who has not booked', async () => {
      expect(await myBookings()).toEqual([]);
    });

    it('requires a login', async () => {
      expect((await request(context.app).get('/api/bookings/me')).status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('marks the booking as cancelled and returns its tickets', async () => {
      const booking = await book(4);
      expect(await seatsLeft()).toBe(96);

      const response = await cancel(booking.id);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ...booking,
        status: 'cancelled',
        event: { ...booking.event, seatsAvailable: 100 },
      });
      expect(await seatsLeft()).toBe(100);
      expect(await myBookings()).toEqual([response.body]);
    });

    it('cannot be done twice', async () => {
      const booking = await book(4);
      await cancel(booking.id);

      const response = await cancel(booking.id);

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: 'ALREADY_CANCELLED',
        message: 'This booking is already cancelled',
      });
      expect(await seatsLeft()).toBe(100);
    });

    it('returns the tickets once when cancelled several times at the same moment', async () => {
      const booking = await book(4);

      const responses = await Promise.all(Array.from({ length: 5 }, () => cancel(booking.id)));

      expect(responses.map((response) => response.status).sort()).toEqual([
        200, 409, 409, 409, 409,
      ]);
      expect(await seatsLeft()).toBe(100);
    });

    it.each([
      ['another user', () => bobToken],
      ['an admin', () => adminToken],
    ])('is refused to %s', async (_case, token) => {
      const booking = await book(4);

      const response = await cancel(booking.id, token());

      expect(response.status).toBe(403);
      expect(response.body.error.message).toBe('Only the person who made a booking can cancel it');
      expect(await seatsLeft()).toBe(96);
    });

    it('is refused from the moment the event starts', async () => {
      const booking = await book(4);
      context.clock.travelTo(concert.startsAt);

      const response = await cancel(booking.id);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_STARTED');
      expect((await myBookings())[0].status).toBe('confirmed');
      expect(await seatsLeft()).toBe(96);
    });

    it('answers 404 for a booking that does not exist', async () => {
      expect((await cancel(randomUUID())).status).toBe(404);
    });

    it('requires a login', async () => {
      const response = await request(context.app).post(`/api/bookings/${randomUUID()}/cancel`);

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/events/:id when tickets were sold', () => {
    const removeEvent = () => send('delete', `/api/events/${eventId}`, adminToken);

    it('is refused while people hold tickets for it', async () => {
      await book(2);

      const response = await removeEvent();

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: 'EVENT_HAS_BOOKINGS',
        message: 'This event cannot be deleted while people hold tickets for it',
      });
      expect(await seatsLeft()).toBe(98);
    });

    it('is allowed once every booking is cancelled, and keeps the booking history', async () => {
      await cancel((await book(2)).id);

      expect((await removeEvent()).status).toBe(204);

      expect((await myBookings())[0]).toMatchObject({
        status: 'cancelled',
        event: { name: concert.name },
      });
    });

    it('is allowed after the event, and keeps the booking history', async () => {
      await book(2);
      context.clock.travelTo('2030-07-02T00:00:00Z');

      expect((await removeEvent()).status).toBe(204);
      expect((await myBookings())[0].status).toBe('confirmed');
    });

    it('still refuses to cancel a booking for a past event that was deleted', async () => {
      const booking = await book(2);
      context.clock.travelTo('2030-07-02T00:00:00Z');
      await removeEvent();

      expect((await cancel(booking.id)).body.error.code).toBe('EVENT_STARTED');
    });

    it('closes the event to every later request', async () => {
      await removeEvent();

      const path = `/api/events/${eventId}`;
      const attempts = await Promise.all([
        send('post', `${path}/book`, adaToken).send({ tickets: 1 }),
        send('post', `${path}/add-seats`, adminToken).send({ seats: 1 }),
        send('put', path, adminToken).send({ price: 1 }),
      ]);
      expect(attempts.map((response) => response.status)).toEqual([404, 404, 404]);
    });
  });
});
