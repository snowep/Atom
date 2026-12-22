import { expect, test } from "@playwright/test";

test("AI Brain API key remains available in session settings after page reload", async ({ page }) => {
  await page.goto("/settings/ai-brain");

  const apiKey = page.getByRole("textbox", { name: "API key" });
  await apiKey.fill("session-only-test-key");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText(/API key is kept only for this browser session/i)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("textbox", { name: "API key" })).toHaveValue("session-only-test-key");

  const storedConfig = await page.evaluate(() => localStorage.getItem("atom.ai-brain.config.v1"));
  expect(storedConfig).not.toContain("session-only-test-key");
  expect(await page.evaluate(() => sessionStorage.getItem("atom.ai-brain.session-key"))).toBe("session-only-test-key");
});
