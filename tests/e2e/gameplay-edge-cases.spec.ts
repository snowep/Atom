import { expect, test } from "@playwright/test";
import { fresh } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

async function openWithSave(page: import("@playwright/test").Page, save: ReturnType<typeof fresh>) {
  const seeded = await page.request.put("/api/save", { data: save });
  if (!seeded.ok()) throw new Error("Failed to seed the local database for this browser test.");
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

test("both medicine recipes consume ingredients and deliver the crafted items", async ({ page }) => {
  const base = fresh("Herbalist Edge Tester");
  const save = {
    ...base,
    place: "market" as const,
    inventory: { ...base.inventory, herb: 3, spiritGrass: 1 },
  };
  await openWithSave(page, save);
  await page.getByRole("button", { name: "Craft Healing Pill · 2 herbs" }).click();
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.healingPill).toBe(1);
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.herb).toBe(1);
  const qiBase = fresh("Qi Recipe Tester");
  const qiSave = { ...qiBase, place: "market" as const, inventory: { ...qiBase.inventory, herb: 1, spiritGrass: 1, healingPill: 1 } };
  const qiSeeded = await page.request.put("/api/save", { data: qiSave });
  if (!qiSeeded.ok()) throw new Error("Failed to seed the local database for the Qi Pill recipe test.");
  const seededState = (await (await page.request.get("/api/save")).json()).save;
  expect(seededState?.place).toBe("market");
  expect(seededState?.inventory?.herb).toBe(1);
  expect(seededState?.inventory?.spiritGrass).toBe(1);
  await page.reload();
  await page.getByRole("button", { name: "Craft Qi Pill · herb + spirit grass" }).click();
  const feedback = (await page.getByRole("alert").allInnerTexts()).filter(Boolean);
  expect(feedback.join(" | ")).toContain("Qi Pill crafted.");
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.qiPill).toBe(1);
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.herb).toBe(0);
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.spiritGrass).toBe(0);
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByText("Healing Pill", { exact: true })).toBeVisible();
  await expect(page.getByText("Qi Pill", { exact: true })).toBeVisible();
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
