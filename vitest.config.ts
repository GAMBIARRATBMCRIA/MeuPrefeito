/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: 'tests/globalSetup.ts',
    setupFiles: ['tests/setup.ts'],
    pool: 'forks',
    maxWorkers: 1,
    minWorkers: 1,
    sequence: { concurrent: false },
  },
});
