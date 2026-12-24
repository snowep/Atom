import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("Jianghu Codex exposes classes, cultivation, NPCs, herbs and secret chains", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Codex Test Wanderer");
  await beginJourney(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "Jianghu Codex" }).click();
  await expect(page.getByRole("heading", { name: "World Codex" })).toBeVisible();
  await expect(page.getByText("Heavenly Doctor", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Sword Saint", { exact: true }).first()).toBeVisible();

  await page.getByRole("tab", { name: "Cultivation" }).click();
  await expect(page.getByText("Third-Tier Warrior", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("Heavenly Transcendent", { exact: false }).first()).toBeVisible();

  await page.getByRole("tab", { name: "NPCs" }).click();
  await expect(page.getByText("Shen Wenyue", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Herbs" }).click();
  await expect(page.getByText("Nine-Leaf Soul Lotus", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Secret quests" }).click();
  await expect(page.getByText("The Last Pulse", { exact: true })).toBeVisible();
  await expect(page.getByText("The Sword Without a Name", { exact: true })).toBeVisible();
});
