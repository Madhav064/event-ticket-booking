import { and, asc, eq, gt, gte, ilike, lte, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { isUniqueViolation } from '../../db/errors.js';
import { events, type Event, type EventCategory } from '../../db/schema.js';
import { ConflictError } from '../../shared/errors.js';

export type NewEvent = Omit<Event, 'id' | 'createdAt'>;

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
    try {
      const [event] = await this.db.insert(events).values(newEvent).returning();
      return event!;
    } catch (error) {
      if (isUniqueViolation(error, 'events_code_unique')) {
        throw new ConflictError(
          'EVENT_CODE_TAKEN',
          `Event code ${newEvent.code} is already in use`,
        );
      }
      throw error;
    }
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

/** A LIKE pattern matching `text` anywhere, with its own % and _ taken literally. */
const containing = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;
