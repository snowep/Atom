import { expect, test } from "@playwright/test";
import { combatTurn, fresh, startCombat } from "../../src/jianghu/engine";
import { openNavigation, seedSave, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("the Iron-Tusk Boar King is the single boss and D20 combat resolves the rescue", async ({ page }) => {
  await page.addInitScript(() => {
    (window as Window & { __atomAudioStarts?: number }).__atomAudioStarts = 0;
    class FakeAudioContext {
      state = "running";
      currentTime = 0;
      destination = {};
      createOscillator() {
        const win = window as Window & { __atomAudioStarts?: number };
        return {
          type: "sine",
          frequency: { setValueAtTime() {} },
          connect() {},
          start() { win.__atomAudioStarts = (win.__atomAudioStarts ?? 0) + 1; },
          stop() {},
        };
      }
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
      }
      resume() { return Promise.resolve(); }
      close() { return Promise.resolve(); }
    }
    Object.defineProperty(window, "AudioContext", { configurable: true, value: FakeAudioContext });
  });
  const base = fresh("Boar King Combat Tester");
  let seeded: ReturnType<typeof fresh> | null = null;

  for (let seed = 1; seed < 2000 && !seeded; seed += 1) {
    const started = startCombat({
      ...base,
      place: "shrine",
      strength: 100,
      agility: 100,
      constitution: 100,
      health: 1000,
      stamina: 100,
      progress: { ...base.progress, herbalist: "boss" },
      flags: [...base.flags, "boar-king-opening"],
      seed,
    }, "Iron-Tusk Boar King");

    if (!("initiative" in started) || started.initiative?.[0] !== "player" || !started.save.combat) continue;
    const candidate = {
      ...started.save,
      combat: { ...started.save.combat, enemyHealth: 1, distanceFt: 5 },
    };
    const attack = combatTurn(candidate, "attack");
    if (attack.ok && attack.save.combat === null && attack.save.flags.includes("boar-king-defeated")) {
      seeded = candidate;
    }
  }
  expect(seeded).not.toBeNull();
  if (!seeded) throw new Error("Could not seed the Boar King combat encounter.");

  const saved = await seedSave(page.request, seeded);
  expect(saved.ok()).toBeTruthy();
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "The Iron-Tusk Boar King" })).toBeVisible();
  await expect(page.getByText(/Intent · Iron-Tusk Charge/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Combat · Round/ })).toBeVisible();
  await page.getByRole("button", { name: /Attack ·/ }).click();
  await expect(page.getByText(/ATTACK ROLL/)).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /ATTACK ROLL/ })).toHaveAttribute("data-animation-state", "result", { timeout: 3_000 });
  await expect.poll(() => page.evaluate(() =>
    (window as Window & { __atomAudioStarts?: number }).__atomAudioStarts ?? 0
  )).toBeGreaterThanOrEqual(9);

  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const save = (await response.json()).save;
    return save.flags.includes("boar-king-defeated") && save.flags.includes("lin-rescued");
  }).toBe(true);
  const response = await page.request.get("/api/save");
  const after = (await response.json()).save;
  expect(after.progress.herbalist).toBe("ending-safe");
  expect(after.npcStates.lin.memories).toContain("rescued-from-iron-tusk-boar-king");
});

test("desktop slide-out navigation switches campaign, journal, and codex sections", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await seedSave(page.request, fresh("Navigation Tester"));
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");
  await openNavigation(page);
  await expect(page.getByRole("button", { name: "World map" })).toBeVisible();

  await page.getByRole("button", { name: "Quest journal" }).click();
  await expect(page.getByRole("heading", { name: "Rescue Lin Zhaoyu and bring him home" })).toBeVisible();

  await openNavigation(page);
  await page.getByRole("button", { name: "Stories" }).click();
  await expect(page.getByRole("heading", { name: "The Missing Herbalist", level: 1 })).toBeVisible();

  await openNavigation(page);
  await page.getByRole("button", { name: "Chronicle" }).click();
  await expect(page.getByRole("heading", { name: "Chronicle" })).toBeVisible();
});

test("mobile navigation opens as a drawer and closes after section selection", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedSave(page.request, fresh("Mobile Navigation Tester"));
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("button", { name: "Quest journal" })).toBeVisible();
  await page.getByRole("button", { name: "Quest journal" }).click();
  await expect(page.getByRole("heading", { name: "Rescue Lin Zhaoyu and bring him home" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quest journal" })).toHaveCount(0);
});
