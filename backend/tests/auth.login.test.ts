import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setupTestApp } from './support/test-app.js';

const ada = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'analytical-engine' };

describe('POST /api/auth/login', () => {
  const context = setupTestApp();
  const login = (body: object) => request(context.app).post('/api/auth/login').send(body);

  beforeEach(async () => {
    await request(context.app).post('/api/auth/register').send(ada);
  });

  it('returns the user and a token for the right credentials', async () => {
    const response = await login({ email: ada.email, password: ada.password });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: expect.any(String), name: ada.name, email: ada.email, role: 'user' },
      token: expect.any(String),
    });
  });

  it('ignores letter case and stray spaces in the email', async () => {
    const response = await login({ email: ' ADA@Example.com ', password: ada.password });

    expect(response.status).toBe(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await login({ email: ada.email, password: 'difference-engine' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: ada.password });

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect',
    });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('works as hard for an unknown email, so timing reveals nothing', async () => {
    const compare = vi.spyOn(bcrypt, 'compare');

    await login({ email: ada.email, password: 'difference-engine' });
    await login({ email: 'nobody@example.com', password: 'difference-engine' });

    const rounds = compare.mock.calls.map(([, hash]) => bcrypt.getRounds(hash));
    expect(rounds).toEqual([10, 10]);
    compare.mockRestore();
  });

  it('rejects a request without credentials', async () => {
    const response = await login({});

    expect(response.status).toBe(400);
    expect(Object.keys(response.body.error.details)).toEqual(['email', 'password']);
  });
});
