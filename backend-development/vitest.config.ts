import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/__tests__/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      JWT_ACCESS_SECRET: 'test-access-secret-key-at-least-32-chars-long',
      JWT_REFRESH_SECRET: 'test-refresh-secret-key-at-least-32-chars-long',
    },
  },
});
