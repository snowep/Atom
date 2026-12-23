import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("the DM mini-map and full map preserve connected route travel", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Map Route Tester");
  await beginJourney(page);

  await expect(page.getByRole("heading", { name: /Kaifeng/, level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Zhongmu County", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Forest", level: 1 })).toBeVisible();

  await openNavigation(page);
  await page.getByRole("button", { name: "World map", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Regional Map" })).toBeVisible();
  const returnToKaifeng = page.getByTestId("map-travel-village");
  await expect(returnToKaifeng).toBeEnabled();
  await returnToKaifeng.click();
  await expect(page.getByRole("heading", { name: /Kaifeng/ })).toBeVisible();
});

test("campaign progress and map location remain consistent after reload", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Persistent Jianghu Tester");
  await beginJourney(page);

  await page.getByRole("button", { name: "Submit action" }).isVisible();
  await openNavigation(page);
  await page.getByRole("button", { name: "Quest journal", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rescue Lin Zhaoyu and bring him home" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Willowbank Village", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rescue Lin Zhaoyu and bring him home" })).toBeVisible();
});
