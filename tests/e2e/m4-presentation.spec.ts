import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("interactive Jianghu map enforces connected travel routes", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Map Tester");
  await beginJourney(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "World map" }).click();
  await expect(page.getByRole("heading", { name: "Jianghu Map" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Travel to Whispering Bamboo Forest" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Travel to Ruined Moon Shrine" })).toBeDisabled();
  await page.getByRole("button", { name: "Travel to Whispering Bamboo Forest" }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Forest" }).first()).toBeVisible();
});

test("character studio equips and persists cosmetic-only appearance", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Wardrobe Tester");
  await beginJourney(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "Character" }).click();
  await expect(page.getByRole("heading", { name: "Character Studio" })).toBeVisible();
  await expect(page.getByText("Age 18 · young adult", { exact: true })).toBeVisible();
  await expect(page.getByText("ARTWORK SLOT")).toHaveCount(0);
  await expect(page.getByText("Image asset pending")).toHaveCount(0);
  await page.getByRole("tab", { name: "Appearance" }).click();
  await page.getByRole("button", { name: "Equip Quiet Scholar" }).click();
  await expect(page.getByText("Quiet Scholar", { exact: true }).first()).toBeVisible();
  await page.reload();
  await openNavigation(page);
  await page.getByRole("button", { name: "Character" }).click();
  await expect(page.getByText("Age 18 · young adult", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Jianghu half-body portrait of Wardrobe Tester" }).first()).toBeVisible();
  await page.getByRole("tab", { name: "Appearance" }).click();
  await expect(page.getByText("Quiet Scholar", { exact: true }).first()).toBeVisible();
});

test("map and character studio remain usable on a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Character name").fill("Mobile Tester");
  await beginJourney(page);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "World map" }).click();
  await expect(page.getByRole("heading", { name: "Jianghu Map" })).toBeVisible();
  await page.getByRole("button", { name: "Travel to Whispering Bamboo Forest" }).click();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "Character" }).click();
  await expect(page.getByRole("heading", { name: "Character Studio" })).toBeVisible();
  await page.getByRole("tab", { name: "Appearance" }).click();
  await expect(page.getByRole("img", { name: "Jianghu full-body character portrait of Mobile Tester" }).first()).toBeVisible();
});
