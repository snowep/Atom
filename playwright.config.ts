import { defineConfig, devices } from "@playwright/test";
import { resolve } from "node:path";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  outputDir: "test-results",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: "npm run start",
    url: baseURL + "/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      HOSTNAME: "127.0.0.1",
      PORT: "3100",
      ATOM_BUILD_BRANCH: "test",
      ATOM_BUILD_COMMIT: "development",
      ATOM_DATA_DIR: resolve(process.cwd(), ".tmp", "playwright-data"),
      ATOM_E2E_TEST_MODE: "1",
    },
  },
});
