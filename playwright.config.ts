import { defineConfig, devices } from '@playwright/test';

const port = 4173;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}/planer/`,
    trace: 'off',
  },
  projects: [
    {
      name: 'iphone',
      // Veličina i dodir iPhonea, u Chromiumu (radi service workera i rada bez interneta).
      use: { ...devices['iPhone 15'], browserName: 'chromium', defaultBrowserType: 'chromium' },
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/planer/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
