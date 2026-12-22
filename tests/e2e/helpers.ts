import type { Page } from "@playwright/test";

/** Complete the default seven-stage character creation flow. The name field must be filled first. */
export async function beginJourney(page: Page): Promise<void> {
  for (let index = 0; index < 6; index += 1) {
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page.getByRole("button", { name: "Begin your journey" }).click();
}

/** Open the mobile drawer; desktop navigation is permanently visible. */
export async function openNavigation(page: Page): Promise<void> {
  const trigger = page.getByRole("button", { name: "Open navigation" });
  if (await trigger.isVisible()) {
    await trigger.click();
    return;
  }
  await page.getByRole("button", { name: "World", exact: true }).waitFor({ state: "visible" });
}
