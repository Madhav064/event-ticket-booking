import { z } from 'zod';

const DEVELOPMENT_DEFAULTS = {
  DATABASE_URL: './.data/matinee',
  JWT_SECRET: 'development-only-secret-never-used-in-production',
};

const environment = z.object({
  API_PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string('DATABASE_URL is required').min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z
    .string('JWT_SECRET is required')
    .min(32, 'JWT_SECRET must be at least 32 characters'),
});

export interface Config {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
}

/**
 * Reads settings from the environment. Development falls back to safe defaults
 * so a fresh clone just runs; production must be explicit or it will not start.
 */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const defaults = env.NODE_ENV === 'production' ? {} : DEVELOPMENT_DEFAULTS;
  const { API_PORT, DATABASE_URL, JWT_SECRET } = environment.parse({ ...defaults, ...env });
  return { port: API_PORT, databaseUrl: DATABASE_URL, jwtSecret: JWT_SECRET };
}
