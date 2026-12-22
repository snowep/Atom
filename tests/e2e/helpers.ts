import type { Page } from "@playwright/test";

/** Complete the default seven-stage character creation flow. The name field must be filled first. */
export async function beginJourney(page: Page): Promise<void> {
  for (let index = 0; index < 6; index += 1) {
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page.getByRole("button", { name: "Begin your journey" }).click();
}

/** Open the slide-out navigation drawer on desktop and mobile. */
export async function openNavigation(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Open navigation" }).click();
}
