import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:34761';
const live = process.env.E2E_LOCAL === '1';
const database = process.env.TEST_DATABASE_URL;
const proxy = new URL(database || 'postgres://127.0.0.1');
proxy.hostname = '127.0.0.1';
proxy.port = '34763';
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  testMatch: live
    ? '**/live-home.spec.ts'
    : database
      ? '**/postgres.spec.ts'
      : ['**/status.spec.ts', '**/home.spec.ts'],
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: [
    {
      command: process.env.E2E_DEV
        ? 'pnpm exec vite dev --host 127.0.0.1 --port 34761 --strictPort'
        : 'node .output/server/index.mjs',
      url: baseURL,
      env: {
        DATABASE_URL: '',
        TEST_DATABASE_URL: '',
        HOST: '127.0.0.1',
        PORT: '34761',
        API_BASE_URL: 'http://127.0.0.1:34762',
        WEB_DIAGNOSTICS: '1',
      },
    },
    ...(database || live
      ? [
          {
            command: 'go run ./cmd/api',
            cwd: '../api',
            url: 'http://127.0.0.1:34762/health',
            env: {
              HOMEPAGE_DEV: '0',
              HOMEPAGE_FILE: live ? '../web/e2e/local.json' : '',
              HOMEPAGE_LOCAL_METRICS: live ? '1' : '0',
              DATABASE_URL: live ? '' : proxy.href,
              API_ADDR: '127.0.0.1:34762',
            },
          },
        ]
      : []),
  ],
});
