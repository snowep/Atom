import { expect, test } from "@playwright/test";

test("loads Atom and confirms local SQLite health", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Atom", exact: true })).toBeVisible();
  await expect(page.getByText(/vanilla MUI v9 components/)).toBeVisible();

  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.status).toBe("ok");
  expect(body.database).toBe("ok");
});

test("exposes a manual update-check action and explains unstamped builds", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "does not contain a valid source commit" }),
  ).toBeVisible();
});

test("downloads to a visible path and launches only a manifest-verified installer", async ({ page }) => {
  await page.route("**/api/updates/check", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        state: "available",
        message: "Atom v0.3.0.1 is ready to download and install.",
        installedVersion: "v0.2.1.0",
        installedCommit: "1".repeat(40),
        availableVersion: "v0.3.0.1",
        latestCommit: "2".repeat(40),
        installer: {
          sourceCommit: "2".repeat(40),
          sha256: "a".repeat(64),
          sizeInBytes: 1024,
          fileName: "Atom-Setup-v0.3.0.1.exe",
          downloadUrl: "https://raw.githubusercontent.com/snowep/Atom/installer-downloads/Atom-Setup-v0.3.0.1.exe",
        },
      }),
    });
  });
  await page.route("**/api/updates/install", async (route) => {
    expect(route.request().method()).toBe("POST");
    await route.fulfill({
      status: 202,
      contentType: "application/json",
      body: JSON.stringify({
        version: "v0.3.0.1",
        fileName: "Atom-Setup-v0.3.0.1.exe",
        sha256: "a".repeat(64),
        sizeInBytes: 1024,
        downloadPath: "C:\\Users\\Test\\Downloads\\Atom\\Atom-Setup-v0.3.0.1.exe",
        message: "The SHA-256 verified installer was saved to C:\\Users\\Test\\Downloads\\Atom\\Atom-Setup-v0.3.0.1.exe and opened.",
      }),
    });
  });

  await page.goto("/");
  await expect(page.getByText(/Installed: v0.2.1.0 · commit 11111111 · Latest main: 22222222/)).toBeVisible();
  await expect(page.getByText(/SHA-256 manifest verified/)).toBeVisible();
  await page.getByRole("button", { name: "Download & Update" }).click();
  await expect(page.getByText(/Downloads.*Atom-Setup-v0.3.0.1.exe/)).toBeVisible();
});
