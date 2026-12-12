import { and, asc, eq, gt, gte, ilike, lte, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { isUniqueViolation } from '../../db/errors.js';
import { events, type Event, type EventCategory } from '../../db/schema.js';
import { ConflictError } from '../../shared/errors.js';

export type NewEvent = Omit<Event, 'id' | 'createdAt'>;
export type EventChanges = Partial<Omit<NewEvent, 'seatsAvailable'>>;

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPriceInPaise?: number;
  maxPriceInPaise?: number;
}

export class EventRepository {
  constructor(private readonly db: Database) {}

  async create(newEvent: NewEvent): Promise<Event> {
    const [event] = await this.db
      .insert(events)
      .values(newEvent)
      .returning()
      .catch(explainTakenCode(newEvent.code));
    return event!;
  }

  findById(id: string): Promise<Event | undefined> {
    return this.db.query.events.findFirst({ where: eq(events.id, id) });
  }

  /**
   * Reads an event and locks its row until the transaction ends. Anyone else
   * booking, cancelling or adding seats waits, then sees the latest numbers.
   */
  async findByIdForUpdate(id: string): Promise<Event | undefined> {
    const [event] = await this.db.select().from(events).where(eq(events.id, id)).for('update');
    return event;
  }

  async update(id: string, changes: EventChanges): Promise<Event | undefined> {
    const [event] = await this.db
      .update(events)
      .set(changes)
      .where(eq(events.id, id))
      .returning()
      .catch(explainTakenCode(changes.code));
    return event;
  }

  /**
   * Adds seats, or removes them when `change` is negative. Done in SQL instead
   * of read-then-write, so simultaneous changes all count.
   */
  async adjustSeats(id: string, change: number): Promise<Event | undefined> {
    const [event] = await this.db
      .update(events)
      .set({ seatsAvailable: sql`${events.seatsAvailable} + ${change}` })
      .where(eq(events.id, id))
      .returning();
    return event;
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.db.delete(events).where(eq(events.id, id)).returning();
    return deleted.length > 0;
  }

  findStartingAfter(moment: Date): Promise<Event[]> {
    return this.list(gt(events.startsAt, moment));
  }

  search(filters: EventFilters): Promise<Event[]> {
    const { name, venue, category, from, to, minPriceInPaise, maxPriceInPaise } = filters;
    return this.list(
      and(
        name ? ilike(events.name, containing(name)) : undefined,
        venue ? ilike(events.venue, containing(venue)) : undefined,
        category && eq(events.category, category),
        from && gte(events.startsAt, from),
        to && lte(events.startsAt, to),
        minPriceInPaise === undefined ? undefined : gte(events.priceInPaise, minPriceInPaise),
        maxPriceInPaise === undefined ? undefined : lte(events.priceInPaise, maxPriceInPaise),
      ),
    );
  }

  private list(condition: SQL | undefined): Promise<Event[]> {
    return this.db
      .select()
      .from(events)
      .where(condition)
      .orderBy(asc(events.startsAt), asc(events.code));
  }
}

/** Turns the unique index's complaint into an error the client can act on. */
const explainTakenCode =
  (code: string | undefined) =>
  (error: unknown): never => {
    if (isUniqueViolation(error, 'events_code_unique')) {
      throw new ConflictError('EVENT_CODE_TAKEN', `Event code ${code} is already in use`);
    }
    throw error;
  };

/** A LIKE pattern matching `text` anywhere, with its own % and _ taken literally. */
const containing = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;
