import { resetSave } from "./helpers";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

async function completeDefaultCreation(page: Page): Promise<void> {
  await page.getByLabel("Character name").fill("Mobile Axe Tester");
  for (let index = 0; index < 6; index += 1) {
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page.getByRole("button", { name: "Begin your journey" }).click();
}

async function expectNoViolations(page: Page, view: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const violations = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.map((node) => node.target),
  }));
  expect(violations, `${view} has WCAG 2.2 AA accessibility violations.`).toEqual([]);
}

test("mobile navigation and character sheet pass WCAG 2.2 AA scans", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await completeDefaultCreation(page);

  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("button", { name: "Character", exact: true })).toBeVisible();
  await expectNoViolations(page, "Mobile navigation");

  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByRole("button", { name: "Character", exact: true })).toBeHidden();
  await expectNoViolations(page, "Mobile character sheet");
});
