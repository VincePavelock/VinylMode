import { defineConfig } from 'vitest/config';

/** Security-rules tests. Run via `npm run test:rules` (starts the emulators). */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/rules/**/*.test.ts'],
    testTimeout: 20000,
    hookTimeout: 30000,
    fileParallelism: false,
    globals: true,
  },
});
