import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("the DM shows the healer and clue-giver who are present in Willowbank", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("NPC Schedule Tester");
  await beginJourney(page);

  await expect(page.getByRole("heading", { name: "Kaifeng (Dongjing / Bianjing)", level: 1 })).toBeVisible();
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
  const npcReply = page.getByRole("textbox", { name: "Search prepared replies or write a custom NPC reply" });
  await expect(npcReply).toHaveValue("Where did Lin go?");

  await npcReply.fill("Ask about life around here");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText(/Willowbank is a riverside village/i).last()).toBeVisible();

  await npcReply.fill('asking nicely "what happen here lately?"');
  await page.getByRole("button", { name: "Send reply" }).click();

  await expect(page.getByText(/lower bamboo path toward the Longmen Grottoes/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tracks in the Bamboo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lin's Last Route" })).toBeVisible();
});

test("NPC chat accepts free text and first-meeting suggestions do not reveal local opportunities", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Free Chat Tester");
  await beginJourney(page);
  await page.getByRole("heading", { name: "People here" }).waitFor();
  await page.getByRole("button", { name: "Talk", exact: true }).first().click();

  const message = page.getByRole("textbox", { name: "Search prepared replies or write a custom NPC reply" });
  await expect(message).toBeVisible();
  await expect(page.getByRole("button", { name: "Introduce yourself" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ask about life around here" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ask how their day is going" })).toBeVisible();

  await message.fill("I travelled a long way to see how people live in this village.");
  await message.press("Shift+Enter");
  await expect(message).toHaveValue("I travelled a long way to see how people live in this village.\n");
  await message.press("Enter");
  await expect(page.getByText("I travelled a long way to see how people live in this village.", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/I hear you|What would you like to know/i).first()).toBeVisible();
  await expect(page.getByText(/What led you to think of it that way/i)).toHaveCount(0);
});

test("recent local-event questions receive an authored village rumour before a campaign starts", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Recent Rumour Tester");
  await beginJourney(page);
  await page.getByRole("heading", { name: "People here" }).waitFor();

  const peoplePanel = page.getByRole("heading", { name: "People here" }).locator("xpath=../..");
  const grandmother = page.getByTestId("nearby-npc-grandmother");
  await expect(grandmother.getByText("Lin Yueqin", { exact: true })).toBeVisible();
  await grandmother.getByRole("button", { name: "Talk", exact: true }).click();

  const message = page.getByRole("textbox", { name: "Search prepared replies or write a custom NPC reply" });
  await message.fill("What's been happening around here lately?");
  await page.getByRole("button", { name: "Send reply" }).click();

  await expect(page.getByText(/Lin Zhaoyu has been asking about the old shrine again/i).last()).toBeVisible();
});

test("NPC identity concealment remains in the Codex until discovered", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("NPC Identity Tester");
  await beginJourney(page);

  await openNavigation(page);
  await page.getByRole("button", { name: "Jianghu Codex" }).click();
  await page.getByRole("tab", { name: "NPCs" }).click();

  await expect(page.getByText("Unknown individual").first()).toBeVisible();
  await expect(page.getByText(/Occupation unknown/).first()).toBeVisible();
  await expect(page.getByText("Black Veil Envoy", { exact: true })).toHaveCount(0);
});
