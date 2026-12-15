import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testMatch: 'quick-start.spec.ts',
  use: { baseURL: process.env['SSR_BASE_URL'] },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env['PLAYWRIGHT_CHROMIUM_CHANNEL'] } },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
