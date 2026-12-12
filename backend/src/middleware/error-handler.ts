import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, NotFoundError, ValidationError } from '../shared/errors.js';

export const unknownRoute: RequestHandler = (req) => {
  throw new NotFoundError(`No route matches ${req.method} ${req.path}`);
};

/** Turns anything thrown while handling a request into the API's one error shape. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const appError = toAppError(error);
  const { status, code, message, details } = appError;
  res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (isMalformedJson(error)) return new ValidationError('Request body is not valid JSON');

  // Unexpected: log the cause for us, reveal nothing to the caller.
  console.error(error);
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on our side');
}

function isMalformedJson(error: unknown): boolean {
  return error instanceof SyntaxError && 'type' in error && error.type === 'entity.parse.failed';
}
