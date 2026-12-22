import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation } from "./helpers";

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
