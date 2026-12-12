import type { Booking, EventItem, Session } from '../../src/api/types';

const DAY = 24 * 60 * 60 * 1000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY).toISOString();

export const userSession: Session = {
  user: { id: 'user-1', name: 'Asha Verma', email: 'asha@example.com', role: 'user' },
  token: 'user-token',
};
export const adminSession: Session = {
  user: { id: 'admin-1', name: 'Box Office', email: 'admin@example.com', role: 'admin' },
  token: 'admin-token',
};

export const makeEvent = (change: Partial<EventItem> = {}): EventItem => ({
  id: 'event-1',
  code: 'CONC-11',
  name: 'Monsoon Static',
  venue: 'Siri Fort Auditorium, Delhi',
  category: 'concert',
  startsAt: daysFromNow(5),
  price: 1499,
  seatsAvailable: 180,
  ...change,
});

export const makeBooking = (change: Partial<Booking> = {}): Booking => ({
  id: 'booking-1',
  event: makeEvent(),
  tickets: 2,
  totalPrice: 2998,
  bookedAt: daysFromNow(-1),
  status: 'confirmed',
  ...change,
});
