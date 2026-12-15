import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: 'hydration.spec.ts',
  use: {
    baseURL: process.env['SSR_BASE_URL'],
    browserName: 'chromium',
    channel: process.env['PLAYWRIGHT_CHROMIUM_CHANNEL'],
  },
});
