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

test("the focused campaign has one objective and Lin's route advances from dialogue memory", async ({ page }) => {
  await openWithSave(page, fresh("Campaign Objective Tester"));
  await expect(page.getByRole("heading", { name: "Rescue Lin Zhaoyu and bring him home" })).toBeVisible();
  await expect(page.getByText("One campaign · One objective · One boss")).toBeVisible();

  await page.getByRole("button", { name: "Begin the Missing Herbalist" }).click();
  await expect(page.getByRole("heading", { name: "An Empty Herbal Stall" })).toBeVisible();

  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("Where did Lin go?");
  await page.getByRole("button", { name: "Submit action" }).click();
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText(/lower bamboo path toward the Ruined Moon Shrine/)).toBeVisible();
  await expect(page.getByText("Lin's Last Route", { exact: true })).toBeVisible();

  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    return (await response.json()).save?.progress?.herbalist;
  }).toBe("trail");
  const stored = (await (await page.request.get("/api/save")).json()).save;
  expect(stored.flags).toContain("heard-grandmother");
  expect(stored.npcStates.grandmother.memories).toContain("story:herbalist:ask");
});

test("the Iron-Tusk Boar King is the single campaign boss and gates Lin's rescue", async ({ page }) => {
  const base = fresh("Boar King Tester");
  let seed = 1;
  while (seed < 500) {
    const candidate = startCombat({
      ...base,
      place: "shrine",
      strength: 200,
      agility: 1,
      constitution: 100,
      health: 1000,
      stamina: 100,
      progress: { ...base.progress, herbalist: "boss" },
      flags: [...base.flags, "boar-king-opening"],
      seed,
    }, "Iron-Tusk Boar King");
    if ("initiative" in candidate && candidate.initiative?.[0] === "enemy") break;
    seed += 1;
  }
  expect(seed).toBeLessThan(500);

  const save = {
    ...base,
    place: "shrine" as const,
    strength: 200,
    agility: 1,
    constitution: 100,
    health: 1000,
    stamina: 100,
    progress: { ...base.progress, herbalist: "boss" },
    flags: [...base.flags, "boar-king-opening"],
    seed,
  };
  await openWithSave(page, save);

  await expect(page.getByRole("heading", { name: "The Iron-Tusk Boar King" })).toBeVisible();
  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("Fight the Iron-Tusk Boar King");
  await page.getByRole("button", { name: "Submit action" }).click();

  await expect(page.getByRole("heading", { name: /Combat · Round 1/ })).toBeVisible();
  await expect(page.getByRole("status").getByText(/BOAR KING · INITIATIVE STRIKE/)).toBeVisible();
  await page.getByRole("button", { name: /Attack ·/ }).click();
  await expect(page.getByRole("alert").last()).toContainText("Campaign objective updated: escort Lin Zhaoyu to Willowbank.");

  const stored = (await (await page.request.get("/api/save")).json()).save;
  expect(stored.combat).toBeNull();
  expect(stored.flags).toContain("boar-king-defeated");
  expect(stored.flags).toContain("lin-rescued");
  expect(stored.progress.herbalist).toBe("ending-safe");
  expect(stored.npcStates.lin.memories).toContain("rescued-from-iron-tusk-boar-king");
  await expect(page.getByText("Defeat the Iron-Tusk Boar King")).toBeVisible();
});

test("Healing Pill crafting consumes two herbs and persists medicine as a secondary market service", async ({ page }) => {
  const base = fresh("Healing Recipe Tester");
  const save = { ...base, place: "market" as const, inventory: { ...base.inventory, herb: 3 } };
  await openWithSave(page, save);
  await page.getByRole("button", { name: /Local services and trade/ }).click();
  await page.getByRole("button", { name: "Craft Healing Pill · 2 herbs" }).click();
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.healingPill).toBe(1);
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.inventory?.herb).toBe(1);
});

test("crafting without ingredients fails without changing the saved inventory", async ({ page, request }) => {
  const base = fresh("Crafting Failure Tester");
  const save = { ...base, place: "market" as const, inventory: { ...base.inventory, herb: 0, spiritGrass: 0 } };
  await openWithSave(page, save);
  await page.getByRole("button", { name: /Local services and trade/ }).click();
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

test("unrelated bandit patrol encounters are not exposed in the focused campaign", async ({ page }) => {
  const save = { ...fresh("Focused Campaign Tester"), place: "forest" as const };
  await openWithSave(page, save);
  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("challenge a bandit patrol");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("alert").last()).toContainText("cannot resolve");
  const stored = (await (await page.request.get("/api/save")).json()).save;
  expect(stored.combat).toBeNull();
});
