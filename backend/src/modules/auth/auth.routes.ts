import { Router } from 'express';
import { parse } from '../../shared/validation.js';
import { registerSchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    res.status(201).json(await auth.register(parse(registerSchema, req.body)));
  });

  return router;
}
