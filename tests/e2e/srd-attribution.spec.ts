import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation, resetSave } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("Codex exposes SRD 5.2.1 attribution and no unpopulated art tab", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Rules Reference Tester");
  await beginJourney(page);

  await openNavigation(page);
  await page.getByRole("button", { name: "Jianghu Codex", exact: true }).click();
  const rulesTab = page.getByRole("tab", { name: "Rules & credits" });
  await expect(rulesTab).toBeVisible();
  await rulesTab.click();

  await expect(page.getByText(/This work includes material from the System Reference Document 5\.2\.1/)).toBeVisible();
  await expect(page.getByRole("link", { name: "D&D Beyond SRD 5.2.1" })).toHaveAttribute("href", "https://www.dndbeyond.com/srd");
  await expect(page.getByRole("tab", { name: "World art" })).toHaveCount(0);
});
