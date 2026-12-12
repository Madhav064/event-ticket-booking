import type { InTransaction } from '../../db/transactions.js';
import type { Clock } from '../../shared/clock.js';
import { ConflictError, NotFoundError } from '../../shared/errors.js';
import type { BookingWithEvent } from './booking.repository.js';

export class BookingService {
  constructor(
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
      if (event.startsAt <= now) {
        throw new ConflictError('EVENT_STARTED', 'This event has already started');
      }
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
}

function describeSeatsLeft(seats: number): string {
  if (seats === 0) return 'This event is sold out';
  return seats === 1 ? 'Only 1 seat is left' : `Only ${seats} seats are left`;
}
