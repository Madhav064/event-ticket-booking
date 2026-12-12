import { Router } from 'express';
import { requireAdmin } from '../../middleware/authenticate.js';
import { parse, parseId } from '../../shared/validation.js';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './event.schemas.js';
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
    const matches = await events.search(parse(searchEventsSchema, req.query));
    res.json(matches.map(toEventView));
  });

  router.put('/:id', requireAdmin, async (req, res) => {
    const id = parseId(req.params);
    const changes = parse(updateEventSchema, req.body);
    res.json(toEventView(await events.update(id, changes)));
  });

  router.delete('/:id', requireAdmin, async (req, res) => {
    await events.delete(parseId(req.params));
    res.status(204).end();
  });

  router.post('/:id/add-seats', requireAdmin, async (req, res) => {
    const id = parseId(req.params);
    const { seats } = parse(addSeatsSchema, req.body);
    res.json(toEventView(await events.addSeats(id, seats)));
  });

  return router;
}
