import { expect, test } from "@playwright/test";
import { beginJourney } from "./helpers";
import { fresh, SAVE_KEY } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("all primary navigation controls switch to their destination without runtime errors", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await page.getByLabel("Character name").fill("Navigation Audit");
  await beginJourney(page);

  const destinations = [
    ["World map", "Jianghu Map"],
    ["Stories", "The Missing Herbalist"],
    ["Quest journal", "Rescue Lin Zhaoyu and bring him home"],
    ["Chronicle", "Chronicle"],
    ["Character", "Character Studio"],
    ["World", "Willowbank Village"],
  ] as const;

  for (const [control, heading] of destinations) {
    await page.getByRole("button", { name: control, exact: true }).click();
    await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();
  }

  expect(pageErrors).toEqual([]);
});

test("the Dungeon Master narrative and natural-language commands share one persistent world state", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await page.getByLabel("Character name").fill("DM Command Audit");
  await beginJourney(page);

  await expect(page.getByRole("heading", { name: "Willowbank Village", level: 1 })).toBeVisible();
  await expect(page.getByText(/You are DM Command Audit/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "People here" })).toBeVisible();
  await expect(page.getByText("Lin Yueqin", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Unknown traveler", { exact: true })).toHaveCount(0);

  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("begin the campaign");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("heading", { name: "An Empty Herbal Stall" })).toBeVisible();

  await command.fill("Where did Lin go?");
  await page.getByRole("button", { name: "Submit action" }).click();
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText(/lower bamboo path toward the Ruined Moon Shrine/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tracks in the Bamboo" })).toBeVisible();
  await expect(page.getByText("Lin's Last Route", { exact: true })).toBeVisible();

  await command.fill("travel to the bamboo forest");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Forest", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tracks in the Bamboo" })).toBeVisible();

  await command.fill("look around");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("alert").last()).toContainText("medicine pouch");

  expect(pageErrors).toEqual([]);
});

test("market purchase, equip, repair, manual, crafting, and medicine controls work", async ({ page }) => {
  const base = fresh("Market Button Audit");
  const save = {
    ...base,
    place: "market" as const,
    coins: 5000,
    health: 40,
    qi: 0,
    inventory: { ...base.inventory, herb: 8, spiritGrass: 4 },
    equipmentDurability: { ...base.equipmentDurability, "wooden-sword": 42, "traveler-vest": 55 },
    skills: Object.fromEntries(Object.entries(base.skills).map(([id, skill]) => [id, { ...skill, level: 10, xp: 0 }])) as typeof base.skills,
  };
  const seeded = await page.request.put("/api/save", { data: save });
  if (!seeded.ok()) throw new Error("Failed to seed the local database for the market browser test.");
  await page.goto("/");
  await page.getByRole("button", { name: /Local services and trade/ }).click();

  const buyButtons = page.getByRole("button", { name: /^Buy(?: ·.*)?$/ });
  for (let attempt = 0; attempt < 30 && await buyButtons.count(); attempt += 1) {
    const first = buyButtons.first();
    if (!(await first.isEnabled())) break;
    await first.click();
  }

  const equipButtons = page.getByRole("button", { name: /^Equip$/ });
  for (let attempt = 0; attempt < 30 && await equipButtons.count(); attempt += 1) {
    const first = equipButtons.first();
    if (!(await first.isEnabled())) break;
    await first.click();
  }

  const learnButtons = page.getByRole("button", { name: /^Learn$/ });
  for (let attempt = 0; attempt < 30 && await learnButtons.count(); attempt += 1) {
    const first = learnButtons.first();
    if (!(await first.isEnabled())) break;
    await first.click();
  }

  const repairButtons = page.getByRole("button", { name: /^Repair ·/ });
  for (let attempt = 0; attempt < 30 && await repairButtons.count(); attempt += 1) {
    const first = repairButtons.first();
    if (!(await first.isEnabled())) break;
    await first.click();
  }

  await page.getByRole("button", { name: "Craft Healing Pill · 2 herbs" }).click();
  await expect.poll(async () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}").inventory?.healingPill, SAVE_KEY)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Craft Qi Pill · herb + spirit grass" }).click();
  await expect.poll(async () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}").inventory?.qiPill, SAVE_KEY)).toBeGreaterThan(0);

  const useButtons = page.getByRole("button", { name: "Use", exact: true });
  for (let attempt = 0; attempt < 30 && await useButtons.count(); attempt += 1) {
    const first = useButtons.first();
    if (!(await first.isEnabled())) break;
    await first.click();
  }

  await expect(page.getByRole("heading", { name: "South Gate Armorer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Martial Manual Trader" })).toBeVisible();
});

test("character rename and save export/import controls work", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Save Button Audit");
  await beginJourney(page);

  await page.getByRole("button", { name: "Character", exact: true }).click();
  await page.getByRole("button", { name: "Rename" }).click();
  await page.getByRole("textbox", { name: "Character name" }).fill("Renamed Audit");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Renamed Audit", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: /Tools & account/i }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("jianghu-save.json");

  const raw = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
  expect(raw).not.toBeNull();
  await page.getByRole("button", { name: "Import save" }).click();
  await page.locator('input[type="file"]').last().setInputFiles({
    name: "audit-save.json",
    mimeType: "application/json",
    buffer: Buffer.from(raw ?? "{}"),
  });
  await expect(page.getByText("Save imported successfully.")).toBeVisible();
});

test("reset button respects confirmation and returns to character creation", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Reset Button Audit");
  await beginJourney(page);
  await page.getByRole("button", { name: /Tools & account/i }).click();

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Reset local journey" }).click();
  await expect(page.getByText("Reset Button Audit", { exact: true }).first()).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset local journey" }).click();
  await expect(page.getByRole("heading", { name: "A life before the Jianghu" })).toBeVisible();
});

test("streaming presentation survives narrow, tablet, laptop, and desktop viewports", async ({ page }) => {
  const pageErrors: string[] = [];
  const svgRequests: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("request", (request) => {
    if (/\.svg(?:$|\?)/i.test(request.url())) svgRequests.push(request.url());
  });

  await page.goto("/");
  await page.getByLabel("Character name").fill("Responsive Audit");
  await beginJourney(page);
  await expect(page.getByRole("img", { name: /Stylized ink-wash landscape of/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /Jianghu half-body portrait of/ }).first()).toBeVisible();
  await expect(page.locator('img[src$=".svg"]')).toHaveCount(0);

  for (const viewport of [
    { width: 320, height: 740 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.getByRole("heading", { name: "Willowbank Village" })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `horizontal overflow at ${viewport.width}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
  }

  expect(svgRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("every visible button in the primary game shell has an accessible name", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Accessibility Audit");
  await beginJourney(page);

  const buttons = page.locator("button:visible");
  const count = await buttons.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    const button = buttons.nth(index);
    const accessibleName = await button.evaluate((element) => {
      const ariaLabel = element.getAttribute("aria-label")?.trim();
      const title = element.getAttribute("title")?.trim();
      const text = element.textContent?.replace(/\s+/g, " ").trim();
      return ariaLabel || title || text || "";
    });
    expect(accessibleName, `button at visible index ${index} has no accessible name`).not.toBe("");
  }
});


test("default MUI surface styling is consistent across gameplay views", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Visual System Audit");
  await beginJourney(page);

  const destinations = [
    ["World map", "Jianghu Map"],
    ["Stories", "The Missing Herbalist"],
    ["Quest journal", "Rescue Lin Zhaoyu and bring him home"],
    ["Chronicle", "Chronicle"],
    ["Character", "Character Studio"],
    ["World", "Willowbank Village"],
  ] as const;

  for (const [control, heading] of destinations) {
    await page.getByRole("button", { name: control, exact: true }).click();
    await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();

    const surface = page.locator(".MuiPaper-outlined:visible").first();
    await expect(surface).toBeVisible();
    const radius = await surface.evaluate((element) => getComputedStyle(element).borderRadius);
    expect(radius, `surface radius on ${control}`).toBe("12px");

    const button = page.getByRole("button", { name: control, exact: true });
    const buttonHeight = await button.evaluate((element) => Number.parseFloat(getComputedStyle(element).minHeight));
    expect(buttonHeight).toBeGreaterThanOrEqual(44);
  }
});


test("primary navigation uses consistent MUI iconography without emoji glyphs", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Navigation Icon Audit");
  await beginJourney(page);

  for (const label of ["World", "World map", "Stories", "Quest journal", "Chronicle", "Character"]) {
    const control = page.getByRole("button", { name: label, exact: true });
    await expect(control).toBeVisible();
    await expect(control.locator("svg.MuiSvgIcon-root")).toHaveCount(1);
    await expect(control).toHaveAccessibleName(label);
  }
});

test("mobile navigation drawer opens, routes, closes, and hydrates without mismatch warnings", async ({ page }) => {
  const pageErrors: string[] = [];
  const hydrationWarnings: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/hydration|did not match|server html|server-rendered html|text content does not match/i.test(text)) {
      hydrationWarnings.push(text);
    }
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Character name").fill("Mobile Navigation Audit");
  await beginJourney(page);

  const openNavigation = page.getByRole("button", { name: "Open navigation" });
  await expect(openNavigation).toBeVisible();

  for (const [destination, heading] of [
    ["World map", "Jianghu Map"],
    ["Stories", "The Missing Herbalist"],
    ["Quest journal", "Rescue Lin Zhaoyu and bring him home"],
    ["Chronicle", "Chronicle"],
    ["Character", "Character Studio"],
    ["World", "Willowbank Village"],
  ] as const) {
    await openNavigation.click();
    const destinationButton = page.getByRole("button", { name: destination, exact: true });
    await expect(destinationButton).toBeVisible();
    await destinationButton.click();
    await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();
    await expect(destinationButton).toBeHidden();
  }

  expect(pageErrors).toEqual([]);
  expect(hydrationWarnings).toEqual([]);
});
