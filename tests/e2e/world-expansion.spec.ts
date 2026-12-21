import { expect, test } from "@playwright/test";
import { fresh, SAVE_KEY } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

async function openWithSave(page: import("@playwright/test").Page, save: ReturnType<typeof fresh>) {
  await page.addInitScript(
    ({ key, raw }) => localStorage.setItem(key, raw),
    { key: SAVE_KEY, raw: JSON.stringify(save) },
  );
  await page.goto("/");
}

test("the expanded world map connects the river town to the mountain pass", async ({ page }) => {
  await openWithSave(page, { ...fresh("Map Tester"), place: "market" as const });
  await page.getByRole("button", { name: /Lantern River Town/ }).click();
  await expect(page.getByText("Lantern River Town", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: /Cloudbreak Pass/ }).click();
  await expect(page.getByText("Cloudbreak Pass", { exact: true }).first()).toBeVisible();
});

test("asking the caravan scout for a rumor unlocks the river story", async ({ page }) => {
  await openWithSave(page, { ...fresh("Story Unlock Tester"), place: "river-town" as const });
  await expect(page.getByText("Unknown traveler", { exact: true })).toBeVisible();
  await expect(page.getByText("River-road guide", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Learn name · Persuasion" })).toBeVisible();
  await page.getByRole("button", { name: "Ask for a rumour" }).click();
  await expect(page.getByRole("status")).toContainText("Local rumour");
  await page.getByRole("button", { name: "Stories" }).click();
  await expect(page.getByRole("button", { name: "Begin story" })).toBeEnabled();
  await page.getByRole("button", { name: "Begin story" }).click();
  await expect(page.getByText("A Ledger Without a Seal", { exact: true })).toBeVisible();
});
