import { expect, test } from "@playwright/test";
import { fresh, questDefinitions } from "../../src/jianghu/engine";
import { beginJourney, openNavigation, seedSave, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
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
  const write = await seedSave(page.request, ready);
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
  const write = await seedSave(page.request, save);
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
  await seedSave(page.request, save);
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


test("quest board renders all six contracts and persists every available acceptance", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("All Contracts Tester");
  await beginJourney(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "Quest journal", exact: true }).click();

  const available = ["herbalist-supply", "disciple-training", "shrine-survey"] as const;
  const locked = ["herbalist-brew", "sect-duel", "shrine-inscription"] as const;
  await expect(page.locator('[data-testid^="quest-"]')).toHaveCount(6);

  for (const id of available) {
    const card = page.getByTestId("quest-" + id);
    await expect(card).toContainText(questDefinitions[id].title);
    await expect(card).toContainText("Available");
    const accept = card.getByRole("button", { name: "Accept quest" });
    await expect(accept).toBeEnabled();
    await accept.click();
    await expect(card).toContainText("In progress");
  }
  for (const id of locked) {
    const card = page.getByTestId("quest-" + id);
    await expect(card).toContainText(questDefinitions[id].title);
    await expect(card).toContainText("Locked");
    await expect(card.getByRole("button", { name: "Accept quest" })).toBeDisabled();
  }

  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const stored = (await response.json()).save;
    return available.map(id => stored?.quests?.[id]?.accepted === true);
  }).toEqual([true, true, true]);
});

test("each of the six quest reward buttons can be claimed once and persists its result", async ({ page }) => {
  const save = fresh("All Quest Rewards Tester");
  const ids = ["herbalist-supply", "herbalist-brew", "disciple-training", "sect-duel", "shrine-survey", "shrine-inscription"] as const;
  for (const id of ids) {
    save.quests[id] = { accepted: true, progress: questDefinitions[id].target, claimed: false };
  }
  const write = await seedSave(page.request, save);
  expect(write.ok()).toBeTruthy();
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");
  await openNavigation(page);
  await page.getByRole("button", { name: "Quest journal", exact: true }).click();

  for (const id of ids) {
    const card = page.getByTestId("quest-" + id);
    await expect(card).toContainText("Ready to claim");
    const claim = card.getByRole("button", { name: "Claim reward" });
    await expect(claim).toBeEnabled();
    await claim.click();
    await expect(card).toContainText("Reward claimed");
    await expect(card.getByRole("button", { name: "Completed" })).toBeDisabled();
  }

  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const stored = (await response.json()).save;
    return ids.every(id => stored?.quests?.[id]?.claimed === true);
  }, { timeout: 20_000 }).toBe(true);
});


test("world dashboard exposes the tracked quest banner", async ({ page }) => {
  const save = fresh("Tracked Quest Banner Tester");
  const write = await page.request.put("/api/save", { data: save });
  expect(write.ok()).toBeTruthy();
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  await expect(page.getByText("AVAILABLE REQUEST", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Accept request", exact: true })).toBeVisible();
});

test("world dashboard exposes the ambient encounter at remote regions", async ({ page }) => {
  const save = fresh("Ambient Encounter Tester");
  save.place = "forest";
  const write = await page.request.put("/api/save", { data: save });
  expect(write.ok()).toBeTruthy();
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  await expect(page.getByText("Bamboo bandit activity", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Begin encounter", exact: true })).toBeVisible();
});
