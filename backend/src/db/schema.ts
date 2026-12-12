import { relations, sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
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
    // Deleted events stay stored because past bookings still refer to them.
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('events_code_unique')
      .on(table.code)
      .where(sql`${table.deletedAt} is null`),
    // Last line of defence: even a buggy query cannot oversell an event.
    check('events_seats_not_negative', sql`${table.seatsAvailable} >= 0`),
    check('events_price_not_negative', sql`${table.priceInPaise} >= 0`),
  ],
);

export const bookingStatus = pgEnum('booking_status', ['confirmed', 'cancelled']);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id),
    tickets: integer().notNull(),
    // Fixed when booking, so later price changes never alter what was paid.
    totalPriceInPaise: bigint('total_price_in_paise', { mode: 'number' }).notNull(),
    status: bookingStatus().notNull().default('confirmed'),
    bookedAt: timestamp('booked_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('bookings_user_id_index').on(table.userId, table.bookedAt),
    index('bookings_event_id_index').on(table.eventId),
    check('bookings_tickets_positive', sql`${table.tickets} > 0`),
  ],
);

export const bookingRelations = relations(bookings, ({ one }) => ({
  event: one(events, { fields: [bookings.eventId], references: [events.id] }),
}));

export type User = typeof users.$inferSelect;
export type UserRole = User['role'];
export type Event = typeof events.$inferSelect;
export type EventCategory = Event['category'];
export type Booking = typeof bookings.$inferSelect;
