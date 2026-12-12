import type { Event } from '../../db/schema.js';
import type { Clock } from '../../shared/clock.js';
import { ValidationError } from '../../shared/errors.js';
import { toPaise } from '../../shared/money.js';
import type { EventRepository } from './event.repository.js';
import type { CreateEventInput } from './event.schemas.js';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: Clock,
  ) {}

  create({ price, ...details }: CreateEventInput): Promise<Event> {
    this.assertInFuture(details.startsAt);
    return this.events.create({ ...details, priceInPaise: toPaise(price) });
  }

  private assertInFuture(startsAt: Date): void {
    if (startsAt > this.now()) return;
    const message = 'An event must start in the future';
    throw new ValidationError(message, { startsAt: [message] });
  }
}
