// Playwright config for BanglaNewsGuard E2E tests.
//
// The suite runs against the REAL locally running servers — no mocks:
//   backend  FastAPI on http://127.0.0.1:8000  (see tests/e2e/README.md)
//   frontend Vite dev on http://127.0.0.1:5173 (proxies /api to the backend)
//
// Start both servers FIRST, then run `npm test` from tests/e2e/.
// The config deliberately has no `webServer` block: the backend needs the
// project venv and the frontend needs `npm run dev`, and both must stay up
// for the whole run (history and the sample loader are stateful).
// See tests/e2e/README.md for the exact commands.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  // One worker: tests share the backend SQLite history, the 30/min analyze
  // rate limit, and the alternating sample loader — parallel workers would
  // race each other and make results flaky.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
})
