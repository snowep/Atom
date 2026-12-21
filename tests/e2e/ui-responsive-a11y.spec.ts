import { expect, test } from "@playwright/test";
import { beginJourney } from "./helpers";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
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
        await page.getByRole("button", { name: "Open navigation" }).click();
      }
      await page.getByRole("button", { name: destination, exact: true }).click();
      await expect.poll(
        () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        { message: `Horizontal overflow at ${width}px in ${destination}` },
      ).toBeLessThanOrEqual(1);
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
