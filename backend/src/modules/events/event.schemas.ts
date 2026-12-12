import { z } from 'zod';
import { eventCategory } from '../../db/schema.js';
import { toPaise } from '../../shared/money.js';

const MAX_PRICE_IN_RUPEES = 1_000_000;
const MAX_SEATS = 1_000_000;

const requiredText = (label: string, maxLength: number) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(1, `${label} is required`)
    .max(maxLength, `${label} is too long`);

const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - toPaise(value)) < 1e-6;

export const createEventSchema = z.object({
  code: requiredText('Event code', 20)
    .toUpperCase()
    .regex(/^[A-Z0-9-]+$/, 'Event code can only contain letters, numbers and hyphens'),
  name: requiredText('Name', 150),
  venue: requiredText('Venue', 150),
  category: z.enum(
    eventCategory.enumValues,
    `Category must be one of: ${eventCategory.enumValues.join(', ')}`,
  ),
  startsAt: z.iso
    .datetime({ offset: true, error: 'Date and time must be ISO 8601 with a time zone' })
    .transform((value) => new Date(value)),
  price: z
    .number('Price must be a number')
    .min(0, 'Price cannot be negative')
    .max(MAX_PRICE_IN_RUPEES, 'Price is too high')
    .refine(hasAtMostTwoDecimals, 'Price can have at most two decimal places'),
  seatsAvailable: z
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative')
    .max(MAX_SEATS, 'That is more seats than an event can have'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
