import { defineConfig, devices } from "@playwright/test";
import { resolve } from "node:path";

const browserProjects = [
  { name: "chromium", port: 3100, dataDirectory: "chromium", device: devices["Desktop Chrome"] },
  { name: "firefox", port: 3101, dataDirectory: "firefox", device: devices["Desktop Firefox"] },
  { name: "webkit", port: 3102, dataDirectory: "webkit", device: devices["Desktop Safari"] },
] as const;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  outputDir: "test-results",
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: browserProjects.map((project) => ({
    name: project.name,
    use: {
      ...project.device,
      baseURL: "http://127.0.0.1:" + project.port,
      extraHTTPHeaders: {
        Origin: "http://127.0.0.1:" + project.port,
        "Sec-Fetch-Site": "same-origin",
      },
    },
  })),
  webServer: browserProjects.map((project) => ({
    command: "npm run start",
    url: "http://127.0.0.1:" + project.port + "/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      HOSTNAME: "127.0.0.1",
      PORT: String(project.port),
      ATOM_BUILD_BRANCH: "test",
      ATOM_BUILD_COMMIT: "development",
      ATOM_DATA_DIR: resolve(process.cwd(), ".tmp", "playwright-data", project.dataDirectory),
      ATOM_E2E_TEST_MODE: "1",
      ATOM_ENABLE_DEVELOPER_TOOLS: "1",
    },
  })),
});
