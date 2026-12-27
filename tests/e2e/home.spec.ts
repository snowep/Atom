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

test("exposes a manual update-check action", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Update notifications are enabled for installed builds produced from main." }),
  ).toBeVisible();
});
