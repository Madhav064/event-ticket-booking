import type { Booking } from '../../db/schema.js';
import { toRupees } from '../../shared/money.js';
import { toEventView, type EventView } from '../events/event.view.js';
import type { BookingWithEvent } from './booking.repository.js';

/** A booking as the API presents it. */
export interface BookingView {
  id: string;
  event: EventView;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: Booking['status'];
}

export function toBookingView(booking: BookingWithEvent): BookingView {
  return {
    id: booking.id,
    event: toEventView(booking.event),
    tickets: booking.tickets,
    totalPrice: toRupees(booking.totalPriceInPaise),
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
  };
}
