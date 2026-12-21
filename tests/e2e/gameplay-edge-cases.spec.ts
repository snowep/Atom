import { expect, test } from "@playwright/test";
import { fresh, startCombat } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

async function openWithSave(page: import("@playwright/test").Page, save: ReturnType<typeof fresh>) {
  const seeded = await page.request.put("/api/save", { data: save });
  if (!seeded.ok()) throw new Error("Failed to seed the local database for this browser test.");
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");
}

test("quest acceptance, objective progress, and reward claiming work end to end", async ({ page }) => {
  await openWithSave(page, fresh("Quest Edge Tester"));
  const disciplineQuest = page.getByText("Discipline of the Body", { exact: true }).locator("xpath=../..");
  await disciplineQuest.getByRole("button", { name: "Accept quest" }).click();
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.quests?.["disciple-training"]?.accepted).toBe(true);
  await page.getByRole("button", { name: "Other activities" }).click();
  for (let turn = 1; turn <= 3; turn++) {
    await page.getByRole("button", { name: "Train martial basics" }).click();
    await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.quests?.["disciple-training"]?.progress).toBe(turn);
  }
  const claim = disciplineQuest.getByRole("button", { name: "Claim reward" });
  await expect(claim).toBeEnabled();
  await claim.click();
  await expect(page.getByText(/Quest completed: Discipline of the Body/)).toBeVisible();
});

test("a combat encounter can be started and won through the battle controls", async ({ page }) => {
  const save = {
    ...fresh("Combat Edge Tester"),
    place: "forest" as const,
    strength: 100,
    constitution: 100,
    health: 480,
    stamina: 100,
  };
  await openWithSave(page, save);
  await page.getByRole("button", { name: "Begin encounter" }).click();
  await expect(page.getByText("Bamboo Bandit", { exact: true })).toBeVisible();
  const attack = page.getByRole("button", { name: /Attack ·/ });
  for (let turn = 0; turn < 4; turn++) {
    if (await attack.count() === 0) break;
    await attack.click();
  }
  await expect(page.getByText(/Victory\. You gained 12 coins/)).toBeVisible();
  await expect(attack).toHaveCount(0);
});

test("Healing Pill crafting consumes two herbs and persists the medicine", async ({ page }) => {
  const base = fresh("Healing Recipe Tester");
  const save = { ...base, place: "market" as const, inventory: { ...base.inventory, herb: 3 } };
  await openWithSave(page, save);
  await page.getByRole("button", { name: "Craft Healing Pill · 2 herbs" }).click();
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.healingPill).toBe(1);
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.herb).toBe(1);
});

test("crafting without ingredients fails without changing the saved inventory", async ({ page, request }) => {
  const base = fresh("Crafting Failure Tester");
  const save = { ...base, place: "market" as const, inventory: { ...base.inventory, herb: 0, spiritGrass: 0 } };
  await openWithSave(page, save);
  await page.getByRole("button", { name: "Craft Healing Pill · 2 herbs" }).click();
  await expect(page.getByText("Missing ingredients: 2 herb required.")).toBeVisible();
  await expect.poll(async () => {
    const response = await request.get("/api/save");
    return (await response.json()).save?.name;
  }).toBe("Crafting Failure Tester");
  const response = await request.get("/api/save");
  const stored = (await response.json()).save;
  expect(stored.inventory.herb).toBe(0);
  expect(stored.inventory.healingPill).toBe(0);
});

test("enemy initiative resolves and displays its opening D20 attack", async ({ page }) => {
  let seed = 1;
  while (seed < 500) {
    const candidate = startCombat({ ...fresh("Initiative Tester"), place: "forest", seed }, "Bamboo Bandit");
    if (candidate.initiative?.[0] === "enemy") break;
    seed += 1;
  }
  expect(seed).toBeLessThan(500);
  const base = fresh("Initiative Tester");
  await openWithSave(page, { ...base, place: "forest", seed });
  await page.getByRole("button", { name: "Begin encounter" }).click();
  await expect(page.getByText(/First: Bamboo Bandit/)).toBeVisible();
  await expect(page.getByText("Combat · Round 1", { exact: true })).toBeVisible();
  const roll = page.getByRole("status");
  await expect(roll).toBeVisible();
  await expect(roll.getByText(/INITIATIVE ATTACK|CRITICAL OPENING STRIKE/)).toBeVisible();
  await expect(roll.getByText(/Difficulty/)).toBeVisible();
});


test("bandit patrol starts a multi-enemy encounter with individual targets and initiative", async ({ page }) => {
  const base = fresh("Bandit Patrol Tester");
  const save = { ...base, place: "forest" as const, strength: 100, constitution: 100, health: 1000, stamina: 100 };
  await openWithSave(page, save);
  await page.getByRole("button", { name: "Challenge bandit patrol" }).click();
  await expect(page.getByRole("button", { name: /Target Bamboo Bandit enemy/ })).toHaveCount(2);
  await expect(page.getByText(/First: .*Then: .*Bamboo Bandit/)).toBeVisible();
  const targets = page.getByRole("button", { name: /Target Bamboo Bandit enemy/ });
  await targets.nth(1).click();
  await expect(targets.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(targets.nth(0)).toHaveAttribute("aria-pressed", "false");
});
