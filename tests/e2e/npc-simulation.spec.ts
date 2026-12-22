import { expect, test } from "@playwright/test";
import { beginJourney } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("the DM shows the healer and clue-giver who are present in Willowbank", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("NPC Schedule Tester");
  await beginJourney(page);

  await expect(page.getByRole("heading", { name: "Willowbank Village", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "People here" })).toBeVisible();
  await expect(page.getByText("Mei Qinglan", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Lin Yueqin", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Lin Zhaoyu", { exact: true })).toHaveCount(0);

  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("begin the campaign");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("heading", { name: "An Empty Herbal Stall" })).toBeVisible();

  await command.fill("Where did Lin go?");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByText("Lin Yueqin", { exact: true }).last()).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Search prepared replies or write a custom NPC reply" })).toHaveValue("Where did Lin go?");
  await page.getByRole("button", { name: "Send reply" }).click();

  await expect(page.getByText(/lower bamboo path toward the Ruined Moon Shrine/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tracks in the Bamboo" })).toBeVisible();
  await expect(page.getByText("Lin's Last Route", { exact: true })).toBeVisible();
});

test("NPC identity concealment remains in the Codex until discovered", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("NPC Identity Tester");
  await beginJourney(page);

  await page.getByRole("button", { name: "Jianghu Codex" }).click();
  await page.getByRole("tab", { name: "NPCs" }).click();

  await expect(page.getByText("Unknown individual").first()).toBeVisible();
  await expect(page.getByText(/Occupation unknown/).first()).toBeVisible();
  await expect(page.getByText("Black Veil Envoy", { exact: true })).toHaveCount(0);
});
