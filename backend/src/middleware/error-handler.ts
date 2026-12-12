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
  if (isUnreadableRequest(error)) return explainUnreadable(error.status);

  // Unexpected: log the cause for us, reveal nothing to the caller.
  console.error(error);
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on our side');
}

/** Express marks requests it cannot read, such as oversized bodies, with a 4xx status. */
function isUnreadableRequest(error: unknown): error is Error & { status: number } {
  if (!(error instanceof Error) || !('status' in error)) return false;
  return typeof error.status === 'number' && error.status >= 400 && error.status < 500;
}

function explainUnreadable(status: number): AppError {
  switch (status) {
    case 413:
      return new AppError(status, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
    case 415:
      return new AppError(status, 'UNSUPPORTED_MEDIA_TYPE', 'Request body must be JSON in UTF-8');
    default:
      return new AppError(status, 'BAD_REQUEST', 'The request could not be read');
  }
}

function isMalformedJson(error: unknown): boolean {
  return error instanceof SyntaxError && 'type' in error && error.type === 'entity.parse.failed';
}
