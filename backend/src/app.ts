import express, { type Express } from 'express';
import helmet from 'helmet';
import { errorHandler, unknownRoute } from './middleware/error-handler.js';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(unknownRoute);
  app.use(errorHandler);

  return app;
}
