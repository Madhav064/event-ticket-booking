import { Router } from 'express';
import { currentUser } from '../../middleware/authenticate.js';
import { parse, parseId } from '../../shared/validation.js';
import { bookTicketsSchema } from './booking.schemas.js';
import type { BookingService } from './booking.service.js';
import { toBookingView } from './booking.view.js';

/** Mounted under /api/events, because a booking is made on an event. */
export function bookTicketsRoute(bookings: BookingService): Router {
  const router = Router();

  router.post('/:id/book', async (req, res) => {
    const eventId = parseId(req.params);
    const { tickets } = parse(bookTicketsSchema, req.body);
    const booking = await bookings.book(currentUser(req).userId, eventId, tickets);
    res.status(201).json(toBookingView(booking));
  });

  return router;
}
