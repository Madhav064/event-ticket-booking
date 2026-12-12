import type { Event } from '../../db/schema.js';
import type { InTransaction } from '../../db/transactions.js';
import type { Clock } from '../../shared/clock.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors.js';
import type { BookingRepository, BookingWithEvent } from './booking.repository.js';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly inTransaction: InTransaction,
    private readonly now: Clock,
  ) {}

  /**
   * Books tickets at the event's current price.
   *
   * The event row stays locked from the check to the write, so simultaneous
   * bookings queue up and each one sees the seats the previous one left.
   */
  book(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    return this.inTransaction(async ({ events, bookings }) => {
      const event = await events.findByIdForUpdate(eventId);
      const now = this.now();

      if (!event) throw new NotFoundError('Event not found');
      assertNotStarted(event, now);
      if (tickets > event.seatsAvailable) {
        throw new ConflictError('NOT_ENOUGH_SEATS', describeSeatsLeft(event.seatsAvailable));
      }

      const updatedEvent = await events.adjustSeats(event.id, -tickets);
      const booking = await bookings.create({
        userId,
        eventId: event.id,
        tickets,
        totalPriceInPaise: event.priceInPaise * tickets,
        bookedAt: now,
      });
      return { ...booking, event: updatedEvent! };
    });
  }

  listForUser(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings.findByUser(userId);
  }

  /** Cancels a booking and puts its tickets back on sale. */
  cancel(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return this.inTransaction(async ({ events, bookings }) => {
      const booking = await bookings.findByIdForUpdate(bookingId);

      if (!booking) throw new NotFoundError('Booking not found');
      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the person who made a booking can cancel it');
      }
      if (booking.status === 'cancelled') {
        throw new ConflictError('ALREADY_CANCELLED', 'This booking is already cancelled');
      }

      // An event with tickets out can only have been deleted after it started.
      const event = await events.findByIdForUpdate(booking.eventId);
      if (!event) throw eventStarted();
      assertNotStarted(event, this.now());

      await bookings.markCancelled(booking.id);
      const updatedEvent = await events.adjustSeats(event.id, booking.tickets);
      return { ...booking, status: 'cancelled', event: updatedEvent! };
    });
  }
}

const eventStarted = () => new ConflictError('EVENT_STARTED', 'This event has already started');

function assertNotStarted(event: Event, now: Date): void {
  if (event.startsAt <= now) throw eventStarted();
}

function describeSeatsLeft(seats: number): string {
  if (seats === 0) return 'This event is sold out';
  return seats === 1 ? 'Only 1 seat is left' : `Only ${seats} seats are left`;
}
