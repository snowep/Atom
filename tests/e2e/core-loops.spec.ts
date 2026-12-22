import { expect, test } from "@playwright/test";
import { combatTurn, fresh, startCombat } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

function seedForFailedBoarKingSave(): number {
  for (let seed = 1; seed < 500; seed += 1) {
    const base = fresh("Boar King Combat Tester");
    const started = startCombat({
      ...base,
      place: "shrine",
      agility: 1,
      constitution: 100,
      health: 1000,
      stamina: 100,
      progress: { ...base.progress, herbalist: "boss" },
      flags: [...base.flags, "boar-king-opening"],
      seed,
    }, "Iron-Tusk Boar King");
    let save = started.save;
    let result: ReturnType<typeof combatTurn> | null = null;
    for (let round = 0; round < 2; round += 1) {
      result = combatTurn(save, "guard");
      save = result.save;
    }
    const check = result && "conditionSave" in result ? result.conditionSave : undefined;
    if (check && !check.success) return seed;
  }
  throw new Error("Could not find a deterministic failed Boar King saving throw.");
}

test("the Iron-Tusk Boar King telegraphs its intent and resolves a D20 saving throw", async ({ page }) => {
  const base = fresh("Boar King Combat Tester");
  const seed = seedForFailedBoarKingSave();
  const started = startCombat({
    ...base,
    place: "shrine",
    agility: 1,
    constitution: 100,
    health: 1000,
    stamina: 100,
    progress: { ...base.progress, herbalist: "boss" },
    flags: [...base.flags, "boar-king-opening"],
    seed,
  }, "Iron-Tusk Boar King");
  await page.addInitScript((raw) => localStorage.setItem("jianghu-local-save-v1", raw), JSON.stringify(started.save));
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "The Iron-Tusk Boar King" })).toBeVisible();
  await expect(page.getByText(/Intent · Iron-Tusk Charge/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Combat · Round 1" })).toBeVisible();

  await page.getByRole("button", { name: "Guard" }).first().click();
  await page.getByRole("button", { name: "Guard" }).first().click();
  await expect(page.getByText("DEXTERITY SAVING THROW", { exact: true })).toBeVisible();
  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const saved = (await response.json()).save;
    return saved.combat?.playerEffects?.some((effect: { id: string }) => effect.id === "exposed") ?? false;
  }).toBe(true);
});

test("desktop navigation stays visible and switches the campaign, journal, and codex sections", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript((raw) => localStorage.setItem("jianghu-local-save-v1", raw), JSON.stringify(fresh("Navigation Tester")));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "World map" })).toBeVisible();

  await page.getByRole("button", { name: "Quest journal" }).click();
  await expect(page.getByRole("heading", { name: "Rescue Lin Zhaoyu and bring him home" })).toBeVisible();

  await page.getByRole("button", { name: "Stories" }).click();
  await expect(page.getByRole("heading", { name: "The Missing Herbalist", level: 1 })).toBeVisible();

  await page.getByRole("button", { name: "Chronicle" }).click();
  await expect(page.getByRole("heading", { name: "Chronicle" })).toBeVisible();
});

test("mobile navigation opens as a drawer and closes after section selection", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((raw) => localStorage.setItem("jianghu-local-save-v1", raw), JSON.stringify(fresh("Mobile Navigation Tester")));
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("button", { name: "Quest journal" })).toBeVisible();
  await page.getByRole("button", { name: "Quest journal" }).click();
  await expect(page.getByRole("heading", { name: "Rescue Lin Zhaoyu and bring him home" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quest journal" })).toHaveCount(0);
});
