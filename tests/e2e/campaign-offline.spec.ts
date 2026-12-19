import { expect, test } from "@playwright/test";

test("local solo mode remains usable when cloud account storage is not configured", async ({ page, request }) => {
  const campaigns = await request.get("/api/campaigns");
  expect([401, 503]).toContain(campaigns.status());
  const cloudCharacters = await request.get("/api/cloud/characters");
  expect([401, 503]).toContain(cloudCharacters.status());
  await page.goto("/");
  await expect(page.getByText("Willowbank Village", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("SOLO MODE", { exact: true })).toBeVisible();
});
