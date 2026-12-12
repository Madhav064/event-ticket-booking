import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const userRole = pgEnum('user_role', ['user', 'admin']);

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    email: text().notNull(),
    passwordHash: text('password_hash').notNull(),
    role: userRole().notNull().default('user'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  // Case-insensitive, so Ada@x.com and ada@x.com can never become two accounts.
  (table) => [uniqueIndex('users_email_unique').on(sql`lower(${table.email})`)],
);

export const eventCategory = pgEnum('event_category', [
  'concert',
  'conference',
  'sports',
  'theatre',
  'comedy',
]);

export const events = pgTable(
  'events',
  {
    id: uuid().primaryKey().defaultRandom(),
    code: text().notNull(),
    name: text().notNull(),
    venue: text().notNull(),
    category: eventCategory().notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    // Whole paise, because floating-point rupees do not add up exactly.
    priceInPaise: integer('price_in_paise').notNull(),
    seatsAvailable: integer('seats_available').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('events_code_unique').on(table.code),
    // Last line of defence: even a buggy query cannot oversell an event.
    check('events_seats_not_negative', sql`${table.seatsAvailable} >= 0`),
    check('events_price_not_negative', sql`${table.priceInPaise} >= 0`),
  ],
);

export type User = typeof users.$inferSelect;
export type UserRole = User['role'];
export type Event = typeof events.$inferSelect;
export type EventCategory = Event['category'];
