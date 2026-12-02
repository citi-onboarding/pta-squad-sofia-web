import { defineConfig, devices } from "@playwright/test";

const port = 4173;
const developmentPort = 4174;
const developmentTests = /design-system.*\.spec\.ts/;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: developmentTests,
      use: { ...devices["Desktop Chrome"] },
    },
    // The showcase exists only in development, so its tests use the dev server.
    {
      name: "development",
      testMatch: developmentTests,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: `http://127.0.0.1:${developmentPort}`,
      },
    },
  ],
  webServer: [
    {
      command: `pnpm build && pnpm preview --host 127.0.0.1 --port ${port}`,
      url: `http://127.0.0.1:${port}/health.json`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: `pnpm exec vite --host 127.0.0.1 --port ${developmentPort}`,
      url: `http://127.0.0.1:${developmentPort}/health.json`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
