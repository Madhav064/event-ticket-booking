import { Router } from 'express';
import { requireAdmin } from '../../middleware/authenticate.js';
import { parse } from '../../shared/validation.js';
import { createEventSchema, searchEventsSchema } from './event.schemas.js';
import type { EventService } from './event.service.js';
import { toEventView } from './event.view.js';

export function eventRoutes(events: EventService): Router {
  const router = Router();

  router.post('/', requireAdmin, async (req, res) => {
    const event = await events.create(parse(createEventSchema, req.body));
    res.status(201).json(toEventView(event));
  });

  router.get('/', async (_req, res) => {
    res.json((await events.listUpcoming()).map(toEventView));
  });

  router.get('/search', async (req, res) => {
    const found = await events.search(parse(searchEventsSchema, req.query));
    res.json(found.map(toEventView));
  });

  return router;
}
