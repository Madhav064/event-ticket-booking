import type { Event } from '../../db/schema.js';
import { toRupees } from '../../shared/money.js';

/** An event as the API presents it. */
export interface EventView {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export function toEventView(event: Event): EventView {
  const { id, code, name, venue, category, startsAt, priceInPaise, seatsAvailable } = event;
  return {
    id,
    code,
    name,
    venue,
    category,
    startsAt: startsAt.toISOString(),
    price: toRupees(priceInPaise),
    seatsAvailable,
  };
}
