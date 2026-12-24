import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { beginJourney, openNavigation, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("primary game views do not introduce horizontal page overflow", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Responsive Tester");
  await beginJourney(page);

  const viewports = [320, 390, 768, 1024, 1440];
  const destinations = ["World", "World map", "Stories", "Quest journal", "Chronicle", "Character", "Jianghu Codex"];

  for (const width of viewports) {
    await page.setViewportSize({ width, height: 900 });
    for (const destination of destinations) {
      if (width < 900) {
        const mobileLabels: Record<string, string> = {
          "World": "Bottom tab: World",
          "World map": "Bottom tab: Map",
          "Stories": "Bottom tab: Stories",
          "Quest journal": "Bottom tab: Quests",
          "Chronicle": "Bottom tab: Chronicle",
          "Character": "Bottom tab: Character",
          "Jianghu Codex": "Bottom tab: Codex",
        };
        await page.getByRole("button", { name: mobileLabels[destination], exact: true }).click();
      } else {
        await openNavigation(page);
        await page.getByRole("button", { name: destination, exact: true }).click();
      }
      const dimensions = await page.evaluate(() => {
        const viewport = window.innerWidth;
        const offenders = [...document.querySelectorAll("body *")].map((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return {
            tag: element.tagName.toLowerCase(),
            id: element.id,
            className: typeof element.className === "string" ? element.className.slice(0, 120) : "",
            text: element.textContent?.replace(/\\s+/g, " ").trim().slice(0, 70) ?? "",
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            width: Math.round(rect.width),
            position: style.position,
            display: style.display,
            visibility: style.visibility,
            ariaLabel: element.getAttribute("aria-label"),
            role: element.getAttribute("role"),
            outerHtml: element.outerHTML.slice(0, 620),
            parentHtml: element.parentElement?.outerHTML.slice(0, 520) ?? "",
          };
        }).filter((item) =>
          item.width > 0 &&
          item.right > viewport + 1 &&
          item.display !== "none" &&
          item.visibility !== "hidden"
        ).sort((a, b) => b.right - a.right).slice(0, 12);
        return {
          viewport,
          document: document.documentElement.scrollWidth,
          offenders,
        };
      });
      expect(
        dimensions.document,
        `Horizontal overflow at ${width}px in ${destination}: ${JSON.stringify(dimensions.offenders)}`,
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  }
});

test("mobile navigation is keyboard reachable and opens with Enter", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Character name").fill("Keyboard Tester");
  await beginJourney(page);

  await page.keyboard.press("Tab");
  const navigationButton = page.getByRole("button", { name: "Open navigation" });
  await expect(navigationButton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "World map", exact: true })).toBeVisible();
});


test("mobile controls meet touch targets and respect reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByLabel("Character name").fill("Accessibility Tester");
  await beginJourney(page);

  const navigationButton = page.getByRole("button", { name: "Open navigation" });
  const bounds = await navigationButton.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(44);
  expect(bounds?.height).toBeGreaterThanOrEqual(44);

  await navigationButton.click();
  const worldMapButton = page.getByRole("button", { name: "World map", exact: true });
  const navBounds = await worldMapButton.boundingBox();
  expect(navBounds?.height).toBeGreaterThanOrEqual(44);
  const transitionDuration = await worldMapButton.evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(transitionDuration).toBe("0s");
});


test("Codex tabs expose valid tab-to-panel relationships", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.getByLabel("Character name").fill("Codex Accessibility Tester");
  await beginJourney(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "Jianghu Codex", exact: true }).click();

  const tabList = page.getByRole("tablist", { name: "World Codex topics" });
  await expect(tabList).toBeVisible();
  const tabs = tabList.getByRole("tab");
  await expect(tabs).toHaveCount(7);

  for (let index = 0; index < await tabs.count(); index += 1) {
    const tab = tabs.nth(index);
    const tabId = await tab.getAttribute("id");
    const panelId = await tab.getAttribute("aria-controls");
    expect(tabId).toBeTruthy();
    expect(panelId).toBeTruthy();
    const panel = page.locator("#" + panelId);
    await expect(panel).toHaveAttribute("role", "tabpanel");
    await expect(panel).toHaveAttribute("aria-labelledby", tabId!);
  }

  const npcTab = tabList.getByRole("tab", { name: "NPCs", exact: true });
  await npcTab.click();
  await expect(npcTab).toHaveAttribute("aria-selected", "true");
  const npcPanelId = await npcTab.getAttribute("aria-controls");
  await expect(page.locator("#" + npcPanelId)).toBeVisible();
  await expect(page.locator("#" + npcPanelId).getByText(/NPC names and occupations/)).toBeVisible();
});


test("seven primary game views pass automated WCAG 2.2 AA axe scans", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByLabel("Character name").fill("Axe Accessibility Tester");
  await beginJourney(page);
  const destinations = ["World", "World map", "Stories", "Quest journal", "Chronicle", "Character", "Jianghu Codex"];
  for (const destination of destinations) {
    await openNavigation(page);
    await page.getByRole("button", { name: destination, exact: true }).click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations, `Axe violations in ${destination}: ${JSON.stringify(results.violations.map((item) => ({ id: item.id, impact: item.impact, nodes: item.nodes.length }))) }`).toEqual([]);
  }
});
