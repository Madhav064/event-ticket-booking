import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('needs no settings for local development', () => {
    expect(loadConfig({})).toMatchObject({ port: 4000, databaseUrl: './.data/matinee' });
  });

  it('reads settings from the environment', () => {
    const env = {
      API_PORT: '8080',
      DATABASE_URL: 'postgres://db/matinee',
      JWT_SECRET: 'a-long-enough-secret-for-production-use',
    };

    expect(loadConfig(env)).toEqual({
      port: 8080,
      databaseUrl: 'postgres://db/matinee',
      jwtSecret: 'a-long-enough-secret-for-production-use',
    });
  });

  it.each([
    ['the secret is missing', { DATABASE_URL: 'postgres://db/matinee' }, /JWT_SECRET/],
    ['the secret is short', { DATABASE_URL: 'postgres://db/m', JWT_SECRET: 'abc' }, /JWT_SECRET/],
    ['the database is missing', { JWT_SECRET: 'x'.repeat(32) }, /DATABASE_URL/],
  ])('refuses to start in production when %s', (_case, env, message) => {
    expect(() => loadConfig({ NODE_ENV: 'production', ...env })).toThrow(message);
  });
});
