import { defineConfig, devices } from '@playwright/test';

// Run through `npm run test:e2e`, which points at the private WebKit in .browsers.
const { defaultBrowserType: _a, ...proMax } = devices['iPhone 15 Pro Max'];
const { defaultBrowserType: _b, ...se } = devices['iPhone SE (3rd gen)'];
void _a; void _b;
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  reporter: 'line',
  use: { baseURL: 'http://127.0.0.1:8746/cagewise/' },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 8746 --strictPort',
    stderr: 'pipe',
    url: 'http://127.0.0.1:8746/cagewise/',
  },
  projects: [
    { name: 'desktop-chrome', use: { channel: 'chrome', viewport: { width: 1440, height: 900 } }, testIgnore: /phone/ },
    { name: 'iphone-pro-max', use: { ...proMax, browserName: 'webkit' }, testIgnore: /desktop/ },
    { name: 'iphone-se', use: { ...se, browserName: 'webkit' }, testIgnore: /desktop/ },
  ],
});
