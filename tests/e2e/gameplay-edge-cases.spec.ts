import { expect, test } from "@playwright/test";
import { beginJourney } from "./helpers";
import { fresh } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("asking the present clue-giver advances the one campaign and writes the Chronicle", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Clue Route Tester");
  await beginJourney(page);

  await page.getByRole("button", { name: "Begin the Missing Herbalist" }).click();
  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("Where did Lin go?");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByText("Lin Yueqin", { exact: true }).last()).toBeVisible();
  await page.getByRole("button", { name: "Send reply" }).click();

  await expect(page.getByText(/lower bamboo path toward the Ruined Moon Shrine/i).first()).toBeVisible();
  await expect(page.getByText("Lin's Last Route", { exact: true })).toBeVisible();
  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    return (await response.json()).save?.progress?.herbalist;
  }).toBe("trail");
});

test("the focused campaign rejects an unsupported action without starting unrelated combat", async ({ page }) => {
  const save = { ...fresh("Focused Campaign Tester"), place: "forest" as const };
  await page.request.put("/api/save", { data: save });
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("challenge a bandit patrol");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("alert").last()).toContainText(/cannot resolve/i);

  const stored = (await (await page.request.get("/api/save")).json()).save;
  expect(stored.combat).toBeNull();
  expect(stored.progress.herbalist).toBeUndefined();
});

test("secondary medicine crafting persists and rejects missing ingredients", async ({ page }) => {
  const base = fresh("Crafting Failure Tester");
  const save = {
    ...base,
    place: "market" as const,
    inventory: { ...base.inventory, herb: 0, spiritGrass: 0 },
  };
  await page.request.put("/api/save", { data: save });
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");
  await page.getByRole("button", { name: /Local services and trade/ }).click();

  await page.getByRole("button", { name: "Craft Healing Pill · 2 herbs" }).click();
  await expect(page.getByRole("alert").last()).toContainText(/missing ingredients/i);
  const stored = (await (await page.request.get("/api/save")).json()).save;
  expect(stored.inventory.herb).toBe(0);
  expect(stored.inventory.healingPill).toBe(0);
});
