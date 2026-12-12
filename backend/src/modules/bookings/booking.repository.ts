import type { Database } from '../../db/client.js';
import { bookings, type Booking, type Event } from '../../db/schema.js';

export type NewBooking = Omit<Booking, 'id' | 'status'>;
export type BookingWithEvent = Booking & { event: Event };

export class BookingRepository {
  constructor(private readonly db: Database) {}

  async create(newBooking: NewBooking): Promise<Booking> {
    const [booking] = await this.db.insert(bookings).values(newBooking).returning();
    return booking!;
  }
}
