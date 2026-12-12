import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { setupTestApp } from './support/test-app.js';

describe('application shell', () => {
  const context = setupTestApp();

  it('reports that it is healthy', async () => {
    const response = await request(context.app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers unknown API routes with the standard JSON error shape', async () => {
    const response = await request(context.app).get('/api/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'No route matches GET /api/nope' },
    });
  });

  it('rejects malformed JSON with a clear 400 rather than a stack trace', async () => {
    const response = await request(context.app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Request body is not valid JSON',
    });
  });
});
