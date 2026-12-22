import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("utility actions are grouped under the navigation tools section", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Utility Tester");
  await beginJourney(page);

  const updaterButton = page.getByRole("button", { name: "Check updates" });
  await expect(updaterButton).toBeHidden();
  await openNavigation(page);
  await page.getByRole("button", { name: /Tools & account/i }).click();
  await expect(updaterButton).toBeVisible();
});

test("contextual character stats appear on the world dashboard, not every page", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Focused Layout Tester");
  await beginJourney(page);

  await expect(page.getByRole("heading", { name: "Willowbank Village", level: 1 })).toBeVisible();
  await openNavigation(page);
  await page.getByRole("button", { name: "Stories", exact: true }).click();
  await expect(page.getByRole("heading", { name: "The Missing Herbalist", level: 1 })).toBeVisible();
  await openNavigation(page);
  await page.getByRole("button", { name: "World", exact: true }).click();
  await expect(page.getByRole("heading", { name: "People here" })).toBeVisible();
  await expect(page.getByText("Known connections", { exact: true })).toHaveCount(0);
  await openNavigation(page);
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByText("Known connections", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Character Studio" })).toBeVisible();
});
