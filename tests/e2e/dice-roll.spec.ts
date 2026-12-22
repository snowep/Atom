import { expect, test, type Page } from "@playwright/test";
import { fresh } from "../../src/jianghu/engine";
import { openNavigation } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

async function triggerScoutingRoll(page: Page) {
  const initial = fresh("Dice Test Wanderer");
  const save = { ...initial, place: "forest" as const, progress: { ...initial.progress, herbalist: "trail" } };
  const seeded = await page.request.put("/api/save", { data: save });
  if (!seeded.ok()) throw new Error("Failed to seed the local database for the D20 browser test.");

  await page.goto("/");
  await openNavigation(page);
  await page.getByRole("button", { name: "Stories", exact: true }).click();
  await page.getByRole("button", { name: "Read the tracks carefully" }).click();
  return page.getByRole("status");
}

test("scouting D20 check animates through its phases before revealing the final result", async ({ page }) => {
  const result = await triggerScoutingRoll(page);
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute("data-animation-state", "result", { timeout: 3_000 });
  await expect(result.getByText(/SURVIVAL · NORMAL/)).toBeVisible();
  await expect(result.getByText(/Difficulty 12/)).toBeVisible();
  await expect(result.getByText(/Success|Failure/)).toBeVisible();
});

test("reduced-motion preference skips the dice animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const result = await triggerScoutingRoll(page);
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute("data-animation-state", "result");
  await expect(result.getByText(/SURVIVAL · NORMAL/)).toBeVisible();
  await expect(result.getByText(/Difficulty 12/)).toBeVisible();
});
