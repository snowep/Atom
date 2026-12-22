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
  await page.getByRole("button", { name: "Travel to Lantern River Town", exact: true }).first().click();
  await expect(page.getByText("Lantern River Town", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: /Cloudbreak Pass/ }).click();
  await expect(page.getByText("Cloudbreak Pass", { exact: true }).first()).toBeVisible();
});

test("talking to Lin Yueqin reveals the campaign route and updates the saved chronicle", async ({ page }) => {
  await openWithSave(page, fresh("Story Unlock Tester"));
  await expect(page.getByRole("heading", { name: "Willowbank Village", level: 1 })).toBeVisible();
  await expect(page.getByText("Lin Yueqin", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Begin the Missing Herbalist" }).click();

  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("Where did Lin go?");
  await page.getByRole("button", { name: "Submit action" }).click();
  await page.getByRole("button", { name: "Send reply" }).click();

  await expect(page.getByText(/lower bamboo path toward the Ruined Moon Shrine/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tracks in the Bamboo" })).toBeVisible();
  await expect(page.getByText("Lin's Last Route", { exact: true })).toBeVisible();
});
