import { expect, test } from "@playwright/test";
import { openNavigation } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("character creation saves player class, profession, sect, faction and cultivation identity", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Azure Iron Disciple");

  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Former Sect Disciple/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Iron Body/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Iron Body Adept/ }).click();
  await page.getByRole("button", { name: /Blacksmith/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Shaolin Monastery · Dengfeng/ }).click();
  await page.getByRole("button", { name: /Heavenly Demon/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Begin your journey" }).click();
  await openNavigation(page);
  await page.getByRole("button", { name: "Character" }).click();

  await expect(page.getByText("Iron Body Adept", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Blacksmith", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Shaolin Monastery · Dengfeng · Outer Disciple", { exact: true })).toBeVisible();
  await expect(page.getByText("Heavenly Demon", { exact: true })).toBeVisible();
  await expect(page.getByText("Third-Tier Warrior · Stage 1", { exact: true })).toBeVisible();

  await page.reload();
  await openNavigation(page);
  await page.getByRole("button", { name: "Character" }).click();
  await expect(page.getByText("Iron Body Adept", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Heavenly Demon", { exact: true })).toBeVisible();
});
