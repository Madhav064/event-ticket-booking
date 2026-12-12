import { z } from 'zod';
import { ValidationError } from './errors.js';

const idParams = z.object({ id: z.uuid('This is not a valid id') });

/** Reads the `:id` of a route such as `/events/:id`. */
export const parseId = (params: unknown): string => parse(idParams, params).id;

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
