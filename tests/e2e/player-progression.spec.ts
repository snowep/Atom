import { expect, test } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("character creation saves player class, profession, sect, faction and cultivation identity", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Azure Iron Disciple");

  await page.getByRole("combobox", { name: "Background" }).click();
  await page.getByRole("option", { name: "Former Sect Disciple" }).click();
  await page.getByRole("combobox", { name: "Starting martial path" }).click();
  await page.getByRole("option", { name: "Iron Body" }).click();
  await page.getByRole("combobox", { name: "Starting class" }).click();
  await page.getByRole("option", { name: "Iron Body Adept" }).click();
  await page.getByRole("combobox", { name: "Starting profession" }).click();
  await page.getByRole("option", { name: "Blacksmith" }).click();
  await page.getByRole("combobox", { name: "Sect affiliation" }).click();
  await page.getByRole("option", { name: /Azure Mountain Sect/ }).click();
  await page.getByRole("combobox", { name: "Faction allegiance" }).click();
  await page.getByRole("option", { name: "Heavenly Demon" }).click();

  await page.getByRole("button", { name: "Begin your journey" }).click();
  await page.getByRole("button", { name: "Character" }).click();

  await expect(page.getByText("Iron Body Adept", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Blacksmith", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Azure Mountain Sect · Outer Disciple", { exact: true })).toBeVisible();
  await expect(page.getByText("Heavenly Demon", { exact: true })).toBeVisible();
  await expect(page.getByText("Third-Tier Warrior · Stage 1", { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Character" }).click();
  await expect(page.getByText("Iron Body Adept", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Heavenly Demon", { exact: true })).toBeVisible();
});
