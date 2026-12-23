import { defineConfig } from 'vitest/config';

/**
 * Unit-test runner for the pure logic layer (truth/observability, contracts,
 * session normalization). Kept separate from vite.config.ts so the app build
 * stays untouched.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    reporters: 'default',
  },
});
