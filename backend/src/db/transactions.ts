import { BookingRepository } from '../modules/bookings/booking.repository.js';
import { EventRepository } from '../modules/events/event.repository.js';
import type { Database } from './client.js';

export interface Repositories {
  events: EventRepository;
  bookings: BookingRepository;
}

/** Runs `work` in one transaction: all of its writes happen, or none do. */
export type InTransaction = <Result>(
  work: (repositories: Repositories) => Promise<Result>,
) => Promise<Result>;

export const transactionsOn =
  (db: Database): InTransaction =>
  (work) =>
    db.transaction((tx) =>
      work({ events: new EventRepository(tx), bookings: new BookingRepository(tx) }),
    );
