import { defineConfig, devices } from '@playwright/test';
import { appConfig } from './src/config/env';

const isCI = !!process.env.CI;

/**
 * Playwright configuration.
 *
 * - Cross-browser: Chromium (Chrome) + Firefox, as mandated by the assignment.
 *   WebKit can be added by uncommenting the project below.
 * - Fully parallel; local retries are 0 so flakiness surfaces, CI retries once.
 * - Diagnostics (trace/video/screenshot) are retained on failure even locally,
 *   so a first local failure is debuggable without re-running.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? '50%' : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit/results.xml' }],
    ['allure-playwright', { resultsDir: 'allure-results' }],
  ],

  use: {
    baseURL: appConfig.uiBaseURL,
    // saucedemo exposes stable `data-test` hooks; make getByTestId() use them.
    testIdAttribute: 'data-test',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Optional slow-motion for watching a headed run: SLOWMO=800 npm run test:headed
    ...(process.env.SLOWMO
      ? { launchOptions: { slowMo: Number(process.env.SLOWMO) } }
      : {}),
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    // { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
