import type { Event } from '../../db/schema.js';
import type { Clock } from '../../shared/clock.js';
import { NotFoundError, ValidationError } from '../../shared/errors.js';
import { toPaise } from '../../shared/money.js';
import type { EventRepository } from './event.repository.js';
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from './event.schemas.js';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: Clock,
  ) {}

  async create({ price, ...details }: CreateEventInput): Promise<Event> {
    this.assertInFuture(details.startsAt);
    return this.events.create({ ...details, priceInPaise: toPaise(price) });
  }

  listUpcoming(): Promise<Event[]> {
    return this.events.findStartingAfter(this.now());
  }

  /** Searches every event, past ones included; callers narrow it with a date range. */
  search({ minPrice, maxPrice, ...filters }: SearchEventsInput): Promise<Event[]> {
    return this.events.search({
      ...filters,
      minPriceInPaise: minPrice === undefined ? undefined : toPaise(minPrice),
      maxPriceInPaise: maxPrice === undefined ? undefined : toPaise(maxPrice),
    });
  }

  async update(id: string, { price, startsAt, ...changes }: UpdateEventInput): Promise<Event> {
    const event = assertFound(await this.events.findById(id));
    // Re-sending the current date is fine, even after the event has started.
    const isRescheduled = startsAt && startsAt.getTime() !== event.startsAt.getTime();
    if (isRescheduled) this.assertInFuture(startsAt);

    const priceInPaise = price === undefined ? undefined : toPaise(price);
    return assertFound(await this.events.update(id, { ...changes, startsAt, priceInPaise }));
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    return assertFound(await this.events.adjustSeats(id, seats));
  }

  async delete(id: string): Promise<void> {
    if (!(await this.events.delete(id))) throw new NotFoundError('Event not found');
  }

  private assertInFuture(startsAt: Date): void {
    if (startsAt > this.now()) return;
    const message = 'An event must start in the future';
    throw new ValidationError(message, { startsAt: [message] });
  }
}

function assertFound(event: Event | undefined): Event {
  if (!event) throw new NotFoundError('Event not found');
  return event;
}
