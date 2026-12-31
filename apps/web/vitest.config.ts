import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'json-summary'],
      include: [
        'src/lib/status.ts',
        'src/lib/api.server.ts',
        'src/lib/home.server.ts',
        'src/lib/catalog.ts',
      ],
    },
  },
});
