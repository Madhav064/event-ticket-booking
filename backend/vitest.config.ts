import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 15_000,
    hookTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // Process entry points: wiring only, exercised by running the app.
      exclude: ['src/server.ts', 'src/db/cli/**'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
