import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z.int('Tickets must be a whole number').min(1, 'Book at least one ticket'),
});
