import { and, desc, eq } from 'drizzle-orm';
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

  findByUser(userId: string): Promise<BookingWithEvent[]> {
    return this.db.query.bookings.findMany({
      where: eq(bookings.userId, userId),
      orderBy: desc(bookings.bookedAt),
      with: { event: true },
    });
  }

  /** Reads a booking and locks its row until the transaction ends. */
  async findByIdForUpdate(id: string): Promise<Booking | undefined> {
    const [booking] = await this.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .for('update');
    return booking;
  }

  async existConfirmedFor(eventId: string): Promise<boolean> {
    const booking = await this.db.query.bookings.findFirst({
      where: and(eq(bookings.eventId, eventId), eq(bookings.status, 'confirmed')),
    });
    return booking !== undefined;
  }

  async markCancelled(id: string): Promise<void> {
    await this.db.update(bookings).set({ status: 'cancelled' }).where(eq(bookings.id, id));
  }
}
