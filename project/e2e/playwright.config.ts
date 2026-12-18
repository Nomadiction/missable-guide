import { defineConfig, devices } from '@playwright/test';

const PREVIEW_PORT = 4173;
// An installed browser (msedge, chrome) instead of the downloaded Chromium, for machines where the download is blocked.
const BROWSER_CHANNEL = process.env['E2E_BROWSER_CHANNEL'];
// Set to 1 to also run every test in WebKit, the engine of Telegram on iOS; it needs `npx playwright install webkit`.
const WITH_WEBKIT = process.env['E2E_WEBKIT'] === '1';

// End-to-end tests run against a release build in mode e2e, which keeps the kit reference, with the real bundle.
export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  // No retries: a flaky end-to-end test is a race to find, not to rerun until green.
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: './report', open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PREVIEW_PORT}/`,
    locale: 'ru-RU',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], ...(BROWSER_CHANNEL ? { channel: BROWSER_CHANNEL } : {}) } },
    ...(WITH_WEBKIT ? [{ name: 'iphone', use: { ...devices['iPhone 13'] } }] : []),
  ],
  webServer: {
    command: 'npm run preview:e2e',
    cwd: '..',
    port: PREVIEW_PORT,
    reuseExistingServer: false,
  },
});
