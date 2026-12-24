import { expect, test } from "@playwright/test";
import { fresh, startCombat } from "../../src/jianghu/engine";
import { seedSave } from "./helpers";

test("ten minutes AFK in combat persist the unattended strike and leave gameplay controls usable", async ({ page }) => {
  test.setTimeout(12 * 60 * 1000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));

  const started = startCombat(fresh("AFK Soak Tester"), "Bamboo Bandit");
  expect(started.ok).toBe(true);
  const write = await seedSave(page.request, started.save);
  expect(write.ok()).toBeTruthy();
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Encounter status/ })).toBeVisible();
  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const stored = (await response.json()).save;
    return stored?.livingWorld?.combat?.active === true
      && Number(stored?.livingWorld?.combat?.nextIdleDamageAtMs) > 0;
  }, { timeout: 30_000 }).toBe(true);

  const beforeResponse = await page.request.get("/api/save");
  const before = (await beforeResponse.json()).save;
  const dueAt = before.livingWorld.combat.nextIdleDamageAtMs as number;
  const waitMs = Math.max(600_000, dueAt - Date.now() + 10_000);
  await page.waitForTimeout(waitMs);

  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const stored = (await response.json()).save;
    return stored?.livingWorld?.events?.some((event: { kind: string }) => event.kind === "combat.idle-damage") === true;
  }, { timeout: 60_000, intervals: [1_000, 3_000, 5_000] }).toBe(true);

  const afterResponse = await page.request.get("/api/save");
  const after = (await afterResponse.json()).save;
  expect(after.health).toBeLessThan(before.health);
  expect(after.livingWorld.lastRealTimeMs).toBeGreaterThanOrEqual(dueAt);
  expect(after.livingWorld.events.filter((event: { kind: string }) => event.kind === "combat.idle-damage").length).toBeGreaterThan(0);
  expect(errors).toEqual([]);

  const guard = page.getByTestId("ambient-encounter-card").getByRole("button", { name: "Guard", exact: true });
  await expect(guard).toBeVisible();
  await expect(guard).toBeEnabled();
  await guard.click();
  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    const stored = (await response.json()).save;
    return stored?.combat?.guarding === true || stored?.livingWorld?.combat?.lastPlayerActionAtMs >= dueAt;
  }, { timeout: 15_000 }).toBe(true);
});
