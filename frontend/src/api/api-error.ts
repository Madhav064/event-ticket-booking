/** Messages per form field, as the backend sends them with a validation error. */
export type FieldErrors = Record<string, string[] | undefined>;

/** Any failed request. `message` is always fit to show to the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: FieldErrors = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** The part of an error that belongs next to individual inputs. */
export const fieldErrorsOf = (error: Error | null): FieldErrors =>
  error instanceof ApiError ? error.fields : {};

/** The error itself, unless its messages are already shown next to the inputs. */
export const formErrorOf = (error: Error | null): Error | null =>
  Object.keys(fieldErrorsOf(error)).length > 0 ? null : error;
