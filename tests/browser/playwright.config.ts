import { defineConfig } from '@playwright/test';

const port = 4310;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './specs',
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.env['PLAYWRIGHT_CHROMIUM_CHANNEL'],
  },
  webServer: {
    command: `node node_modules/@angular/cli/bin/ng.js serve --host 127.0.0.1 --port ${port}`,
    url: baseURL,
  },
});
