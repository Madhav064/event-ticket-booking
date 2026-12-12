import { z } from 'zod';
import { ValidationError } from './errors.js';

const idParams = z.object({ id: z.uuid('This is not a valid id') });

/** Reads the `:id` of a route such as `/events/:id`. */
export const parseId = (params: unknown): string => parse(idParams, params).id;

/** Text that PostgreSQL can store: every character is allowed except NUL. */
export const text = (label: string, problem: string) =>
  z
    .string(problem)
    .refine((value) => !value.includes('\0'), `${label} contains a character that is not allowed`);

/**
 * Parses untrusted input with a schema, or throws a ValidationError whose
 * details map each bad field to its messages, ready for a form to display.
 */
export function parse<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;

  const { formErrors, fieldErrors } = z.flattenError(result.error);
  const messages = [
    ...formErrors,
    ...Object.values(fieldErrors as Record<string, string[]>).flat(),
  ];
  throw new ValidationError(messages.join('. '), fieldErrors);
}
