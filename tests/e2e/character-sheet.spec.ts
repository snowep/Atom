import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("Character Studio keeps detailed stats and inventory off the World dashboard", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Character Sheet Tester");
  await beginJourney(page);

  await expect(page.getByRole("region", { name: "Character status" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Recent events" })).toBeVisible();
  await expect(page.getByText("Equipment", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Skills", { exact: true })).toHaveCount(0);

  await openNavigation(page);
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Character sheet" })).toHaveAttribute("aria-selected", "true");
  for (const section of ["Attributes", "Combat", "Equipment", "Martial techniques", "Skills", "Inventory", "Faction standing", "Known connections"]) {
    await expect(page.getByRole("heading", { name: section, exact: true })).toBeVisible();
  }

  await page.getByRole("tab", { name: "Appearance" }).click();
  await expect(page.getByRole("img", { name: /Jianghu full-body character portrait of Character Sheet Tester/ })).toBeVisible();
});

test("save management actions are grouped in Tools & account", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Save Tools Tester");
  await beginJourney(page);

  await openNavigation(page);
  await page.getByRole("button", { name: /Tools & account/i }).click();
  await expect(page.getByRole("button", { name: "Export save" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Import save" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reset local journey" })).toBeVisible();
});
