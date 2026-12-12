import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { setupTestApp } from './support/test-app.js';

const ada = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'analytical-engine' };

describe('POST /api/auth/register', () => {
  const context = setupTestApp();
  const register = (body: object) => request(context.app).post('/api/auth/register').send(body);

  it('creates an account and returns the user with a token', async () => {
    const response = await register(ada);

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user',
    });
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('never returns the password or its hash', async () => {
    const response = await register(ada);

    expect(response.status).toBe(201);
    expect(JSON.stringify(response.body)).not.toMatch(/password|analytical-engine|\$2[aby]\$/i);
  });

  it('does not let anyone register themselves as an admin', async () => {
    const response = await register({ ...ada, role: 'admin' });

    expect(response.body.user.role).toBe('user');
  });

  it('rejects an email that is already registered, whatever its letter case', async () => {
    await register(ada);

    const response = await register({ ...ada, email: 'ADA@example.com' });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'EMAIL_TAKEN',
      message: 'An account with this email already exists',
    });
  });

  it('lets only one of two simultaneous registrations for an email through', async () => {
    const responses = await Promise.all([register(ada), register(ada)]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
  });

  it.each([
    ['a missing name', { ...ada, name: undefined }, 'name'],
    ['a blank name', { ...ada, name: '   ' }, 'name'],
    ['a name the database cannot store', { ...ada, name: 'Ada\u0000' }, 'name'],
    ['an invalid email', { ...ada, email: 'not-an-email' }, 'email'],
    ['a short password', { ...ada, password: 'short' }, 'password'],
    ['a password longer than bcrypt can hash', { ...ada, password: 'x'.repeat(73) }, 'password'],
  ])('rejects %s and names the field', async (_case, body, field) => {
    const response = await register(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toHaveProperty(field);
  });
});
