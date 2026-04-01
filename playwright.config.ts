import { defineConfig, devices } from '@playwright/test'

const PORT = 3001
const baseURL = `http://127.0.0.1:${PORT}`
const e2eAuthSecret = process.env.E2E_AUTH_SECRET ?? 'local-playwright-secret'

process.env.E2E_AUTH_SECRET = e2eAuthSecret

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['html'], ['list']] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: {
    command: `npm run dev -- --hostname 127.0.0.1 --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      E2E_AUTH_SECRET: e2eAuthSecret,
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
