import bcrypt from 'bcryptjs';
import type { NewEvent } from '../modules/events/event.repository.js';
import { toPaise } from '../shared/money.js';
import type { Database } from './client.js';
import { events, users } from './schema.js';

/** Public demo logins, also listed in the README. Change them for a real deployment. */
export const DEMO_ADMIN = {
  name: 'Box Office',
  email: 'admin@matinee.example',
  password: 'matinee-admin',
};
export const DEMO_USER = {
  name: 'Asha Verma',
  email: 'asha@matinee.example',
  password: 'matinee-demo',
};

/** Adds the demo logins and a programme of events. Safe to run more than once. */
export async function seed(db: Database, now: Date): Promise<void> {
  await db
    .insert(users)
    .values([
      { ...(await withHashedPassword(DEMO_ADMIN)), role: 'admin' },
      { ...(await withHashedPassword(DEMO_USER)), role: 'user' },
    ])
    .onConflictDoNothing();

  if ((await db.$count(events)) > 0) return;
  await db.insert(events).values(programme(now));
}

async function withHashedPassword({ name, email, password }: typeof DEMO_USER) {
  return { name, email, passwordHash: await bcrypt.hash(password, 10) };
}

/** Dates are relative to `now`, so the demo never goes stale on the day it is seeded. */
function programme(now: Date): NewEvent[] {
  /** `days` from today at the given time in India (UTC+05:30). */
  const at = (days: number, hour: number, minute = 0) => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() + days);
    date.setUTCHours(hour - 5, minute - 30, 0, 0);
    return date;
  };
  const event = (
    code: string,
    category: NewEvent['category'],
    name: string,
    venue: string,
    startsAt: Date,
    price: number,
    seatsAvailable: number,
  ): NewEvent => ({
    code,
    category,
    name,
    venue,
    startsAt,
    priceInPaise: toPaise(price),
    seatsAvailable,
  });

  return [
    event('PLAY-07', 'theatre', 'The Last Tonga', 'Prithvi Theatre, Mumbai', at(-3, 19), 600, 12),
    event('COMD-21', 'comedy', 'Open Mic, Closed Doors', 'The Habitat, Mumbai', at(2, 20), 399, 46),
    event(
      'CONC-11',
      'concert',
      'Monsoon Static',
      'Siri Fort Auditorium, Delhi',
      at(5, 19, 30),
      1499,
      180,
    ),
    event(
      'PLAY-12',
      'theatre',
      'A Borrowed Throne',
      'Ranga Shankara, Bengaluru',
      at(7, 19, 30),
      450,
      8,
    ),
    event(
      'SPRT-04',
      'sports',
      'City Derby: Reds v Blues',
      'Salt Lake Stadium, Kolkata',
      at(9, 18),
      350,
      5200,
    ),
    event('CONC-14', 'concert', 'Raag After Dark', 'Music Academy, Chennai', at(12, 21), 899.5, 0),
    event('CONF-02', 'conference', 'Test First India', 'HICC, Hyderabad', at(16, 9), 4999, 310),
    event(
      'COMD-24',
      'comedy',
      'Auto Meter Down',
      'Good Shepherd Auditorium, Bengaluru',
      at(19, 20),
      749,
      95,
    ),
    event(
      'SPRT-09',
      'sports',
      'Midnight Half Marathon',
      'Marine Drive, Mumbai',
      at(23, 23),
      1200,
      740,
    ),
    event('CONC-19', 'concert', 'Brass Band Banter', 'Zorba, Delhi', at(27, 20), 999, 64),
    event(
      'PLAY-15',
      'theatre',
      'Two Clerks and a Ceiling Fan',
      'NCPA, Mumbai',
      at(33, 19),
      850,
      130,
    ),
    event(
      'CONF-05',
      'conference',
      'Small Databases, Big Feelings',
      'IIIT Auditorium, Delhi',
      at(41, 10),
      0,
      220,
    ),
  ];
}
