import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openNavigation, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

async function completeDefaultCreation(page: Page): Promise<void> {
  for (let index = 0; index < 6; index += 1) {
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page.getByRole("button", { name: "Begin your journey" }).click();
}

async function scanAccessibility(page: Page, view: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const violations = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => ({
      target: node.target,
      summary: node.failureSummary,
    })),
  }));

  expect(violations, `${view} has WCAG 2.2 AA accessibility violations.`).toEqual([]);
}

test("character creation is accessible without image assets", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A life before the Jianghu" })).toBeVisible();
  await scanAccessibility(page, "Character creation");
});

test("world dashboard is accessible after character creation", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Axe World Tester");
  await completeDefaultCreation(page);
  await expect(page.getByRole("heading", { name: "Kaifeng (Dongjing / Bianjing)", level: 1 })).toBeVisible();
  await scanAccessibility(page, "World dashboard");
});

test("character sheet is accessible after character creation", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Axe Character Tester");
  await completeDefaultCreation(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Character/ }).first()).toBeVisible();
  await scanAccessibility(page, "Character sheet");
});
