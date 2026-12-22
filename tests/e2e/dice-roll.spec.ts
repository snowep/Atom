import { expect, test } from "@playwright/test";
import { fresh } from "../../src/jianghu/engine";
import { openNavigation } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("scouting D20 check animates and announces its result", async ({ page }) => {
  const save = { ...fresh("Dice Test Wanderer"), place: "forest" as const, progress: { ...fresh("Dice Test Wanderer").progress, herbalist: "trail" } };
  const seeded = await page.request.put("/api/save", { data: save });
  if (!seeded.ok()) throw new Error("Failed to seed the local database for the D20 browser test.");
  await page.goto("/");
  await openNavigation(page);
  await page.getByRole("button", { name: "Stories", exact: true }).click();
  await page.getByRole("button", { name: "Read the tracks carefully" }).click();
  const result = page.getByRole("status");
  await expect(result).toBeVisible();
  await expect(result.getByText(/SURVIVAL · NORMAL/)).toBeVisible();
  await expect(result.getByText(/Difficulty 12/)).toBeVisible();
  await expect(result.getByText(/Success|Failure/)).toBeVisible();
});
