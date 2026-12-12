import { z } from 'zod';
import { eventCategory } from '../../db/schema.js';
import { toPaise } from '../../shared/money.js';
import { text } from '../../shared/validation.js';

const MAX_PRICE_IN_RUPEES = 1_000_000;
const MAX_SEATS = 1_000_000;

const requiredText = (label: string, maxLength: number) =>
  text(label, `${label} is required`)
    .trim()
    .min(1, `${label} is required`)
    .max(maxLength, `${label} is too long`);

const moment = (label: string) =>
  z.iso
    .datetime({ offset: true, error: `${label} must be ISO 8601 with a time zone` })
    .transform((value) => new Date(value));

const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - toPaise(value)) < 1e-6;

const category = z.enum(
  eventCategory.enumValues,
  `Category must be one of: ${eventCategory.enumValues.join(', ')}`,
);

const eventDetails = {
  code: requiredText('Event code', 20)
    .toUpperCase()
    .regex(/^[A-Z0-9-]+$/, 'Event code can only contain letters, numbers and hyphens'),
  name: requiredText('Name', 150),
  venue: requiredText('Venue', 150),
  category,
  startsAt: moment('Date and time'),
  price: z
    .number('Price must be a number')
    .min(0, 'Price cannot be negative')
    .max(MAX_PRICE_IN_RUPEES, 'Price is too high')
    .refine(hasAtMostTwoDecimals, 'Price can have at most two decimal places'),
};

export const createEventSchema = z.object({
  ...eventDetails,
  seatsAvailable: z
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative')
    .max(MAX_SEATS, 'That is more seats than an event can have'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

/**
 * Accepts any subset of the details. Seats are refused, not ignored: an admin
 * saving a form opened before the latest bookings would otherwise put those
 * sold seats back on sale.
 */
export const updateEventSchema = z
  .object({
    ...eventDetails,
    seatsAvailable: z.undefined('Seats cannot be edited here. Use POST /api/events/:id/add-seats'),
  })
  .partial()
  .refine((changes) => Object.values(changes).some((value) => value !== undefined), {
    error: 'Send at least one field to update',
    when: ({ issues }) => issues.length === 0,
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z
    .int('Seats must be a whole number')
    .min(1, 'Add at least one seat')
    .max(MAX_SEATS, 'That is more seats than an event can have'),
});

/** A search form submits its empty inputs too; `?name=` means "no name filter". */
const optionalFilter = <Schema extends z.ZodType>(schema: Schema) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const priceFilter = (label: string) =>
  optionalFilter(
    z
      .string(`${label} must be a number`)
      .transform(Number)
      .pipe(z.number(`${label} must be a number`).min(0, `${label} cannot be negative`))
      // No event costs more, and larger numbers would overflow the integer column.
      .transform((value) => Math.min(value, MAX_PRICE_IN_RUPEES)),
  );

export const searchEventsSchema = z
  .object({
    name: optionalFilter(text('Name', 'Name can only be given once').trim()),
    venue: optionalFilter(text('Venue', 'Venue can only be given once').trim()),
    category: optionalFilter(category),
    from: optionalFilter(moment('Start of the date range')),
    to: optionalFilter(moment('End of the date range')),
    minPrice: priceFilter('Minimum price'),
    maxPrice: priceFilter('Maximum price'),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ['from'],
    error: 'The date range ends before it starts',
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { path: ['minPrice'], error: 'Minimum price is higher than maximum price' },
  );

export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
