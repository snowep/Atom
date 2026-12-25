import { expect, test } from "@playwright/test";
import { fresh } from "../../src/jianghu/engine";
import { openNavigation, resetSave, seedSave } from "./helpers";

test.beforeEach(async ({ request, page }) => {
  const cleared = await resetSave(request);
  if (!cleared.ok()) throw new Error("Could not reset the local save before the interaction audit.");
});

test("character creation validates the name and attribute budget across the full wizard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A life before the Jianghu" })).toBeVisible();
  const continueButton = page.getByRole("button", { name: "Continue", exact: true });
  await expect(continueButton).toBeDisabled();
  await expect(page.getByRole("button", { name: "Back", exact: true })).toBeDisabled();

  await page.getByLabel("Character name").fill("Interaction Audit");
  await expect(continueButton).toBeEnabled();
  await continueButton.click();
  await page.getByText("Former Sect Disciple", { exact: true }).click();
  await continueButton.click();
  await page.getByText("Iron Body", { exact: true }).click();
  await continueButton.click();
  await expect(page.getByText("Starting class")).toBeVisible();
  await continueButton.click();
  await page.getByText("Azure Mountain Sect", { exact: true }).first().click();
  await continueButton.click();

  const strength = page.getByRole("slider", { name: "Strength" });
  const agility = page.getByRole("slider", { name: "Agility" });
  await strength.focus();
  await strength.press("ArrowLeft");
  await expect(page.getByText("1 points remaining", { exact: true })).toBeVisible();
  await continueButton.click();
  const beginButton = page.getByRole("button", { name: "Begin your journey", exact: true });
  await expect(beginButton).toBeDisabled();

  await page.getByRole("button", { name: "Back", exact: true }).click();
  await agility.focus();
  await agility.press("ArrowRight");
  await expect(page.getByText("0 points remaining", { exact: true })).toBeVisible();
  await continueButton.click();
  await expect(beginButton).toBeEnabled();
  await beginButton.click();

  await expect(page.getByText("Interaction Audit", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kaifeng (Dongjing / Bianjing)", level: 1 })).toBeVisible();
  await expect.poll(async () => (await (await page.request.get("/api/save")).json()).save?.name, { timeout: 15_000 }).toBe("Interaction Audit");
});

test("AI Brain settings form validates, tests, saves and keeps its key session-scoped", async ({ page }) => {
  await page.route("**/api/ai-brain/test", async (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, message: "Mock provider connection verified." }),
  }));
  await page.goto("/settings/ai-brain");

  const enabledSwitch = page.getByRole("switch");
  await enabledSwitch.click();
  await expect(enabledSwitch).toBeChecked();
  await page.getByRole("combobox", { name: "Provider preset" }).click();
  await page.getByRole("option", { name: /Custom OpenAI-compatible endpoint/ }).click();
  await page.getByLabel("API base URL").fill("https://provider.example/v1");
  await page.getByLabel("API key").fill("sk-test-only-interaction-audit");
  await page.getByLabel("Model identifier").fill("jianghu-test-model");

  const choose = async (label: string, option: RegExp) => {
    await page.getByRole("combobox", { name: label }).click();
    await page.getByRole("option", { name: option }).click();
  };
  await choose("Memory context depth", /Deep/);
  await choose("Response creativity", /Creative \(0\.9\)/);
  await choose("Maximum response tokens", /Detailed · 900/);

  await page.getByRole("button", { name: "Test connection", exact: true }).click();
  await expect(page.getByText("Mock provider connection verified.")).toBeVisible();
  await page.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(page.getByText(/Settings saved/)).toBeVisible();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("atom.ai-brain.config.v1") ?? "{}").enabled)).toBe(true);

  const storage = await page.evaluate(() => ({
    local: Object.values(localStorage).join("\n"),
    session: Object.values(sessionStorage).join("\n"),
  }));
  expect(storage.session).toContain("sk-test-only-interaction-audit");
  expect(storage.local).not.toContain("sk-test-only-interaction-audit");

  await page.reload();
  await expect(page.getByRole("switch")).toBeChecked();
  await expect(page.getByLabel("API base URL")).toHaveValue("https://provider.example/v1");
  await expect(page.getByLabel("API key")).toHaveValue("sk-test-only-interaction-audit");
  await expect(page.getByLabel("Model identifier")).toHaveValue("jianghu-test-model");
  await expect(page.getByRole("combobox", { name: "Memory context depth" })).toContainText("Deep");
  await expect(page.getByRole("combobox", { name: "Response creativity" })).toContainText("Creative (0.9)");
  await expect(page.getByRole("combobox", { name: "Maximum response tokens" })).toContainText("Detailed · 900");
});

test("market buttons buy, equip, repair, learn manuals and craft both medicines", async ({ page, request }) => {
  const save = fresh("Market Interaction Audit");
  save.place = "market";
  save.coins = 5_000;
  save.inventory.herb = 4;
  save.inventory.spiritGrass = 2;
  save.skills.polearms = { ...save.skills.polearms, level: 2 };
  save.ownedEquipment.push("iron-sword");
  save.equipmentDurability["iron-sword"] = 40;
  const seeded = await seedSave(request, save);
  expect(seeded.ok()).toBeTruthy();

  await page.goto("/");
  const services = page.getByRole("button", { name: /Local services and trade/ });
  await expect(services).toBeVisible();
  await services.click();
  await expect(page.getByRole("heading", { name: "Damingfu Armorer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Martial Manual Trader" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Herbalist Workshop" })).toBeVisible();

  const equipmentRow = (name: string) => page.getByText(name, { exact: true })
    .locator("xpath=../..");
  const spear = equipmentRow("Bamboo Spear");
  await spear.getByRole("button", { name: "Buy", exact: true }).click();
  await spear.getByRole("button", { name: "Equip", exact: true }).click();
  await expect.poll(async () => (await (await request.get("/api/save")).json()).save?.weapon).toBe("bamboo-spear");

  const ironSword = equipmentRow("Iron Jian");
  await ironSword.getByRole("button", { name: /^Repair/ }).click();
  await expect.poll(async () => {
    const stored = (await (await request.get("/api/save")).json()).save;
    return stored?.equipmentDurability?.["iron-sword"];
  }).toBe(100);

  const manual = equipmentRow("Spear Ascension Manual");
  await manual.getByRole("button", { name: "Buy · 40c", exact: true }).click();
  await manual.getByRole("button", { name: "Learn", exact: true }).click();
  await expect.poll(async () => {
    const stored = (await (await request.get("/api/save")).json()).save;
    return stored?.techniques?.includes("Rising Spear");
  }).toBe(true);

  await page.getByRole("button", { name: "Craft Healing Pill · 2 herbs", exact: true }).click();
  await expect.poll(async () => (await (await request.get("/api/save")).json()).save?.inventory?.healingPill).toBe(1);
  await page.getByRole("button", { name: "Craft Qi Pill · herb + spirit grass", exact: true }).click();
  await expect.poll(async () => (await (await request.get("/api/save")).json()).save?.inventory?.qiPill).toBe(1);
});

test("Character Studio rename, medicine and body-part controls persist", async ({ page, request }) => {
  const save = fresh("Studio Interaction Audit");
  save.health = 1;
  save.qi = 1;
  save.livingWorld.playerHealth = 1;
  save.coins = 500;
  save.inventory.healingPill = 1;
  save.inventory.qiPill = 1;
  const seeded = await seedSave(request, save);
  expect(seeded.ok()).toBeTruthy();

  await page.goto("/");
  await openNavigation(page);
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Character Studio" })).toBeVisible();

  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await page.getByRole("textbox", { name: "Character name" }).fill("Studio Renamed");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => (await (await request.get("/api/save")).json()).save?.name).toBe("Studio Renamed");

  const healingRow = page.getByText("Healing Pill", { exact: true })
    .locator("xpath=../..");
  await healingRow.getByRole("button", { name: "Use", exact: true }).click();
  await expect.poll(async () => (await (await request.get("/api/save")).json()).save?.inventory?.healingPill).toBe(0);

  const qiRow = page.getByText("Qi Pill", { exact: true })
    .locator("xpath=../..");
  await qiRow.getByRole("button", { name: "Use", exact: true }).click();
  await expect.poll(async () => (await (await request.get("/api/save")).json()).save?.inventory?.qiPill).toBe(0);

  await page.getByRole("tab", { name: "Appearance", exact: true }).click();
  await page.getByRole("combobox", { name: "Body build" }).click();
  await page.getByRole("option", { name: "Broad", exact: true }).click();
  await expect.poll(async () => (await (await request.get("/api/save")).json()).save?.appearance?.parts?.build).toBe("build-broad");
});
