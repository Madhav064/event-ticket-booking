import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 15_000,
    hookTimeout: 30_000,
    // Test files share one server database when TEST_DATABASE_URL is set.
    fileParallelism: !process.env.TEST_DATABASE_URL,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // Process entry points: wiring only, exercised by running the app.
      exclude: ['src/server.ts', 'src/db/cli/**'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
