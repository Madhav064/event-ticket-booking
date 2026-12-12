import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Database } from './db/client.js';
import { errorHandler, unknownRoute } from './middleware/error-handler.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import { TokenService } from './modules/auth/token.service.js';
import { UserRepository } from './modules/auth/user.repository.js';

export interface AppDependencies {
  db: Database;
  jwtSecret: string;
}

/** Composition root: builds the object graph and mounts the routes. */
export function createApp({ db, jwtSecret }: AppDependencies): Express {
  const tokens = new TokenService(jwtSecret);
  const auth = new AuthService(new UserRepository(db), tokens);

  const app = express();

  app.use(helmet());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(auth));

  app.use(unknownRoute);
  app.use(errorHandler);

  return app;
}
