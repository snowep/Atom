import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation } from "./helpers";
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
    ["World map", "Regional Map"],
    ["Stories", "The Missing Herbalist"],
    ["Quest journal", "Rescue Lin Zhaoyu and bring him home"],
    ["Chronicle", "Chronicle"],
    ["Character", "Character Studio"],
    ["World", "Kaifeng (Dongjing / Bianjing)"],
  ] as const;

  for (const [control, heading] of destinations) {
    await openNavigation(page);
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

  await expect(page.getByRole("heading", { name: "Kaifeng (Dongjing / Bianjing)", level: 1 })).toBeVisible();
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
  await expect(page.getByText(/lower bamboo path toward the Longmen Grottoes/).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tracks in the Bamboo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lin's Last Route" })).toBeVisible();

  await command.fill("travel to the bamboo forest");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("heading", { name: "Zhongmu County", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tracks in the Bamboo" })).toBeVisible();

  await command.fill("look around");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByText(/A medicine pouch lies torn in the mud/i).first()).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test("market services remain available as secondary tools at Daming Prefecture", async ({ page }) => {
  const base = fresh("Market Services Tester");
  const save = {
    ...base,
    place: "market" as const,
    coins: 5000,
    inventory: { ...base.inventory, herb: 4, spiritGrass: 2 },
  };
  await page.request.put("/api/save", { data: save });
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  const services = page.getByRole("button", { name: /Local services and trade/ });
  await expect(services).toBeVisible();
  await services.click();
  await expect(page.getByRole("heading", { name: "South Gate Armorer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Martial Manual Trader" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Herbalist Workshop" })).toBeVisible();

  await page.getByRole("button", { name: "Craft Healing Pill · 2 herbs" }).dblclick({ delay: 20 });
  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    return (await response.json()).save?.inventory?.healingPill;
  }).toBe(1);
  const afterCraft = (await (await page.request.get("/api/save")).json()).save;
  expect(afterCraft.inventory.herb).toBe(2);
});

test("character rename and save export/import controls work", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Save Button Audit");
  await beginJourney(page);

  await openNavigation(page);
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await page.getByRole("button", { name: "Rename" }).click();
  await page.getByRole("textbox", { name: "Character name" }).fill("Renamed Audit");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Renamed Audit", { exact: true }).first()).toBeVisible();

  await openNavigation(page);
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
  await openNavigation(page);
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
  await expect(page.getByRole("region", { name: "Character status" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Recent events" })).toBeVisible();
  await expect(page.locator('img[src$=".svg"]')).toHaveCount(0);

  for (const viewport of [
    { width: 320, height: 740 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.getByRole("heading", { name: "Kaifeng (Dongjing / Bianjing)" })).toBeVisible();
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
    ["World map", "Regional Map"],
    ["Stories", "The Missing Herbalist"],
    ["Quest journal", "Rescue Lin Zhaoyu and bring him home"],
    ["Chronicle", "Chronicle"],
    ["Character", "Character Studio"],
    ["World", "Kaifeng (Dongjing / Bianjing)"],
  ] as const;

  for (const [control, heading] of destinations) {
    await openNavigation(page);
    const button = page.getByRole("button", { name: control, exact: true });
    await expect(button).toBeVisible();
    const buttonHeight = await button.evaluate((element) => Number.parseFloat(getComputedStyle(element).minHeight));
    expect(buttonHeight).toBeGreaterThanOrEqual(44);

    await button.click();
    await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();

    const surface = page.locator(".MuiPaper-outlined:visible").first();
    await expect(surface).toBeVisible();
    const radius = await surface.evaluate((element) => getComputedStyle(element).borderRadius);
    expect(radius, `surface radius on ${control}`).toBe("12px");
  }
});


test("primary navigation uses consistent MUI iconography without emoji glyphs", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Navigation Icon Audit");
  await beginJourney(page);

  await openNavigation(page);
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
    ["World map", "Regional Map"],
    ["Stories", "The Missing Herbalist"],
    ["Quest journal", "Rescue Lin Zhaoyu and bring him home"],
    ["Chronicle", "Chronicle"],
    ["Character", "Character Studio"],
    ["World", "Kaifeng (Dongjing / Bianjing)"],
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

test("rapid duplicate NPC reply clicks resolve one conversation turn", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("atom.ai-brain.config.v1", JSON.stringify({
      enabled: true,
      baseUrl: "https://example.invalid/v1",
      model: "test-model",
      temperature: 0.2,
      maxTokens: 120,
    }));
    sessionStorage.setItem("atom.ai-brain.session-key", "test-session-key");
  });
  let dialogueRequests = 0;
  let memoryPosts = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/ai-brain/dialogue")) dialogueRequests += 1;
    if (request.url().includes("/api/ai-brain/memory") && request.method() === "POST") memoryPosts += 1;
  });

  await page.goto("/");
  await page.getByLabel("Character name").fill("Duplicate Reply Tester");
  await beginJourney(page);
  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("begin the campaign");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("heading", { name: "An Empty Herbal Stall" })).toBeVisible();

  await command.fill("Where did Lin go?");
  await page.getByRole("button", { name: "Submit action" }).click();

  const send = page.getByRole("button", { name: "Send reply" });
  await expect(send).toBeEnabled();
  await send.dblclick({ delay: 20 });
  await expect(page.getByText(/lower bamboo path toward the Longmen Grottoes/i).first()).toBeVisible();
  expect(dialogueRequests).toBe(0);
  await expect(page.getByText("Where did Lin go?", { exact: true }).first()).toBeVisible();
  await expect.poll(() => memoryPosts).toBe(1);
  await expect.poll(async () => {
    const response = await page.request.get("/api/save");
    return (await response.json()).save?.progress?.herbalist;
  }).toBe("trail");
});
