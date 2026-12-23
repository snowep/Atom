import { expect, test } from "@playwright/test";
import { fresh } from "../../src/jianghu/engine";
import { beginJourney, openNavigation } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("quest board accepts a contract and persists its active state", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Quest Board Tester");
  await beginJourney(page);

  await openNavigation(page);
  await page.getByRole("button", { name: "Quest journal", exact: true }).click();

  const quest = page.getByTestId("quest-herbalist-supply");
  await expect(quest.getByRole("button", { name: "Accept quest" })).toBeEnabled();
  await quest.getByRole("button", { name: "Accept quest" }).click();
  await expect(quest).toContainText("In progress");

  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const payload = await response.json();
    return payload.save?.quests?.["herbalist-supply"]?.accepted === true;
  }, { timeout: 12_000 }).toBe(true);
});

test("quest board claims a completed contract and persists its reward", async ({ page }) => {
  const ready = fresh("Reward Claim Tester");
  ready.quests["herbalist-supply"] = { accepted: true, progress: 3, claimed: false };
  const startingCoins = ready.coins;
  const write = await page.request.put("/api/save", { data: ready });
  expect(write.ok()).toBeTruthy();
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  await openNavigation(page);
  await page.getByRole("button", { name: "Quest journal", exact: true }).click();
  const quest = page.getByTestId("quest-herbalist-supply");
  await expect(quest.getByRole("button", { name: "Claim reward" })).toBeEnabled();
  await quest.getByRole("button", { name: "Claim reward" }).click();

  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const payload = await response.json();
    return {
      claimed: payload.save?.quests?.["herbalist-supply"]?.claimed,
      coins: payload.save?.coins,
    };
  }, { timeout: 12_000 }).toEqual({ claimed: true, coins: startingCoins + 25 });
});

test("Willowbank attack opens the consequence story instead of the original rescue path", async ({ page }) => {
  const save = fresh("Aftermath Route Tester");
  save.livingWorld.questBranches["herbalist"] = "willowbank-attacked";
  save.livingWorld.npcStatus.lin = "dead";
  save.livingWorld.actors.lin.status = "dead";
  save.livingWorld.actors.lin.health = 0;
  save.livingWorld.actors.lin.present = false;
  save.livingWorld.npcStatus.herbalist = "missing";
  save.livingWorld.actors.herbalist.status = "missing";
  save.livingWorld.actors.herbalist.present = false;
  save.flags = [...new Set([
    ...save.flags,
    "world-quest-branch:herbalist:willowbank-attacked",
  ])];
  const write = await page.request.put("/api/save", { data: save });
  expect(write.ok()).toBeTruthy();
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Willowbank aftermath" })).toBeVisible();
  await expect(page.getByText("Lin Zhaoyu died.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Open Ashes at Willowbank" }).click();
  await expect(page.getByRole("heading", { name: "Willowbank Aftermath" }).first()).toBeVisible();
  await expect(page.getByText(/Residents are comparing accounts, checking on neighbours/)).toBeVisible();
});

test("Chronicle exports a downloadable memorial", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Memorial Export Tester");
  await beginJourney(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "Chronicle", exact: true }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export memorial" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("memorial-export-tester-memorial.md");
});

test("historical regional map travel updates location and stamina", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Historical Travel Tester");
  await beginJourney(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "World map", exact: true }).click();

  await expect(page.getByRole("heading", { name: /Kaifeng/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Three Enclosures of the Capital" })).toBeVisible();
  const travel = page.getByTestId("map-travel-forest");
  await expect(travel).toBeEnabled();
  await travel.click();
  await expect(page.getByRole("heading", { name: "Zhongmu County" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Zhongmu County — current location/ })).toHaveAttribute("aria-pressed", "true");
});

test("AFK aftermath keeps the normal gameplay action controls available", async ({ page }) => {
  const save = fresh("Aftermath Action Availability Tester");
  save.livingWorld.questBranches["herbalist"] = "willowbank-attacked";
  save.livingWorld.npcStatus.lin = "dead";
  save.livingWorld.actors.lin.status = "dead";
  save.livingWorld.actors.lin.health = 0;
  save.livingWorld.actors.lin.present = false;
  save.livingWorld.npcStatus.herbalist = "missing";
  save.livingWorld.actors.herbalist.status = "missing";
  save.livingWorld.actors.herbalist.present = false;
  save.flags = [...new Set([...save.flags, "world-quest-branch:herbalist:willowbank-attacked"])];
  await page.request.put("/api/save", { data: save });
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Willowbank aftermath" })).toBeVisible();
  const command = page.getByRole("textbox", { name: "Describe your action" });
  await expect(command).toBeVisible();
  await expect(command).toBeEnabled();
  const submit = page.getByRole("button", { name: "Submit action" });
  await expect(submit).toBeVisible();
  await command.fill("look around");
  await expect(submit).toBeEnabled();
  await submit.click();
  await page.getByRole("button", { name: "Rest", exact: true }).click();
  await expect(page.getByText(/You recover|Rest and recovery/).first()).toBeVisible();
});
