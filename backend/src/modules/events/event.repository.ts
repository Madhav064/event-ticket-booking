import type { Database } from '../../db/client.js';
import { isUniqueViolation } from '../../db/errors.js';
import { events, type Event } from '../../db/schema.js';
import { ConflictError } from '../../shared/errors.js';

export type NewEvent = Omit<Event, 'id' | 'createdAt'>;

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
}
