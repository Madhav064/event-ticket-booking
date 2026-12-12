export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface Session {
  user: User;
  token: string;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  /** ISO 8601 */
  startsAt: string;
  /** In rupees */
  price: number;
  seatsAvailable: number;
}

export type EventDetails = Omit<EventItem, 'id' | 'seatsAvailable'>;
export type NewEvent = Omit<EventItem, 'id'>;

/** Query parameters of the search endpoint. */
export type EventSearch = Partial<
  Record<'name' | 'venue' | 'category' | 'from' | 'to' | 'minPrice' | 'maxPrice', string>
>;

export interface Booking {
  id: string;
  event: EventItem;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  name: string;
}
