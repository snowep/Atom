import { expect, test } from "@playwright/test";
import { beginJourney } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("scouting D20 check animates and announces its result", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Dice Test Wanderer");
  await beginJourney(page);
  await page.getByRole("button", { name: "Stories", exact: true }).click();
  await page.getByRole("button", { name: "Begin story" }).first().click();
  await page.getByRole("button", { name: "World", exact: true }).click();
  await page.getByRole("button", { name: /Whispering Bamboo Forest/ }).click();
  await page.getByRole("button", { name: "Stories", exact: true }).click();
  await page.getByRole("button", { name: "Read the tracks carefully" }).click();
  const result = page.getByRole("status");
  await expect(result).toBeVisible();
  await expect(result.getByText(/SURVIVAL · NORMAL/)).toBeVisible();
  await expect(result.getByText(/Difficulty 12/)).toBeVisible();
  await expect(result.getByText(/Success|Failure/)).toBeVisible();
});
