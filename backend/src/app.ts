import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Database } from './db/client.js';
import { authenticate } from './middleware/authenticate.js';
import { errorHandler, unknownRoute } from './middleware/error-handler.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import { TokenService } from './modules/auth/token.service.js';
import { UserRepository } from './modules/auth/user.repository.js';
import { BookingRepository } from './modules/bookings/booking.repository.js';
import { bookingRoutes, bookTicketsRoute } from './modules/bookings/booking.routes.js';
import { BookingService } from './modules/bookings/booking.service.js';
import { EventRepository } from './modules/events/event.repository.js';
import { eventRoutes } from './modules/events/event.routes.js';
import { EventService } from './modules/events/event.service.js';
import { transactionsOn } from './db/transactions.js';
import { systemClock, type Clock } from './shared/clock.js';

export interface AppDependencies {
  db: Database;
  jwtSecret: string;
  now?: Clock;
}

/** Composition root: builds the object graph and mounts the routes. */
export function createApp({ db, jwtSecret, now = systemClock }: AppDependencies): Express {
  const tokens = new TokenService(jwtSecret);
  const auth = new AuthService(new UserRepository(db), tokens);

  const inTransaction = transactionsOn(db);
  const events = new EventService(new EventRepository(db), inTransaction, now);
  const bookings = new BookingService(new BookingRepository(db), inTransaction, now);

  const app = express();

  app.use(helmet());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(auth));
  app.use('/api/events', authenticate(tokens), eventRoutes(events), bookTicketsRoute(bookings));
  app.use('/api/bookings', authenticate(tokens), bookingRoutes(bookings));

  app.use(unknownRoute);
  app.use(errorHandler);

  return app;
}
