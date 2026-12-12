import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import type { Database } from '../src/db/client.js';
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

  it.each([
    {
      problem: 'a body over the size limit',
      path: '/api/auth/login',
      type: 'application/json',
      body: JSON.stringify({ email: 'a'.repeat(200_000) }),
      expected: { status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' },
    },
    {
      problem: 'an encoding the server cannot read',
      path: '/api/auth/login',
      type: 'application/json; charset=utf-99',
      body: '{}',
      expected: {
        status: 415,
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Request body must be JSON in UTF-8',
      },
    },
    {
      problem: 'a URL that cannot be decoded',
      path: '/api/bookings/%E0%A4%A/cancel',
      type: 'application/json',
      body: '{}',
      expected: { status: 400, code: 'BAD_REQUEST', message: 'The request could not be read' },
    },
  ])('blames the request, not the server, for $problem', async ({ path, type, body, expected }) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { token } = await context.signUp('Ada');

    const response = await request(context.app)
      .post(path)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', type)
      .send(body);

    const { status, code, message } = expected;
    expect(response.status).toBe(status);
    expect(response.body).toEqual({ error: { code, message } });
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('logs unexpected failures but tells the caller nothing about them', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failure = new Error('connection to 10.0.0.5 refused');
    const brokenDb = { query: { users: { findFirst: () => Promise.reject(failure) } } };
    const app = createApp({ db: brokenDb as unknown as Database, jwtSecret: 'test-secret' });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'whatever' });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side' },
    });
    expect(log).toHaveBeenCalledWith(failure);
    log.mockRestore();
  });
});
