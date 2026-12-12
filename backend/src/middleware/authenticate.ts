import type { Request, RequestHandler } from 'express';
import type { Identity, TokenService } from '../modules/auth/token.service.js';
import { ForbiddenError, UnauthorizedError } from '../shared/errors.js';

const identities = new WeakMap<Request, Identity>();

/** Requires a valid `Authorization: Bearer <token>` header. */
export function authenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    const identity = scheme?.toLowerCase() === 'bearer' && token ? tokens.verify(token) : undefined;
    if (!identity) throw new UnauthorizedError('UNAUTHENTICATED', 'Log in to continue');

    identities.set(req, identity);
    next();
  };
}

/** The caller of a route that sits behind `authenticate`. */
export function currentUser(req: Request): Identity {
  const identity = identities.get(req);
  if (!identity) throw new Error(`${req.path} reads the current user but is not authenticated`);
  return identity;
}

/** Must come after `authenticate`. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (currentUser(req).role !== 'admin') throw new ForbiddenError('Only an admin can do this');
  next();
};
