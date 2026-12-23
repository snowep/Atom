import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("tracked quest and regional encounter prompts are visible on the World view", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Health Audit Tester");
  await beginJourney(page);

  await expect(page.getByTestId("tracked-quest-banner")).toBeVisible();
  await expect(page.getByRole("button", { name: "Accept request" })).toBeVisible();

  await openNavigation(page);
  await page.getByRole("button", { name: "World map", exact: true }).click();
  await page.getByRole("button", { name: /Bamboo Forest.*travel to/ }).click();

  await openNavigation(page);
  await page.getByRole("button", { name: "World", exact: true }).click();
  await expect(page.getByTestId("ambient-encounter-card")).toBeVisible();
  await expect(page.getByRole("button", { name: "Begin encounter" })).toBeVisible();
});

test("event history is readable without making the full log a live region", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Journal Accessibility Tester");
  await beginJourney(page);

  await expect(page.getByRole("region", { name: "Event history" })).toHaveAttribute("aria-live", "off");
  await expect(page.locator('[role="status"][aria-live="polite"][aria-atomic="true"]')).toBeAttached();
});
