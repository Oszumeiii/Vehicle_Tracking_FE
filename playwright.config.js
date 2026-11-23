import { defineConfig, devices } from '@playwright/test'

// End-to-end tests against the real backend (see e2e/README.md). They only read data, apart from
// signing in and out. Without E2E_EMAIL / E2E_PASSWORD every test is skipped.
const port = Number(process.env.E2E_PORT || 5175)
const baseURL = process.env.E2E_BASE_URL || `http://localhost:${port}`

export default defineConfig({
  testDir: 'e2e',
  timeout: 45_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // one backend, one account: keep the runs predictable
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e/.report' }]],
  outputDir: 'e2e/.results',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'vi-VN',
  },
  projects: [
    { name: 'job-follow', testMatch: /job-follow\.spec\.js/, use: { ...devices['Desktop Chrome'] } },
    { name: 'setup', testMatch: /auth\.setup\.js/ },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, storageState: 'e2e/.auth/state.json' },
      dependencies: ['setup'],
      testIgnore: /auth\.setup\.js|job-follow\.spec\.js/,
    },
  ],
  // A dev server of this checkout, proxied to the backend (VITE_BACKEND_URL, default :3000).
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `npx vite --port ${port} --strictPort`, url: baseURL, reuseExistingServer: true, timeout: 60_000 },
})
