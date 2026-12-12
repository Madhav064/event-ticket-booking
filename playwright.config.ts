import { defineConfig } from '@playwright/test';

const API_PORT = '4100';
const WEB_PORT = '5273';

/** Runs the real frontend and backend on spare ports, with a fresh seeded database each time. */
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'journeys', testMatch: 'journeys.spec.ts' },
    { name: 'screenshots', testMatch: 'screenshots.spec.ts' },
  ],
  webServer: [
    {
      command: 'node e2e/fresh-database.mjs && npm run db:seed -w backend && npm start -w backend',
      url: `http://localhost:${API_PORT}/api/health`,
      env: { API_PORT, DATABASE_URL: './.data/e2e' },
    },
    {
      command: `npm run dev -w frontend -- --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_PORT },
    },
  ],
});
