import { expect, test } from "@playwright/test";

test("database read failures never trigger a silent character reset", async ({ page }) => {
  await page.route("**/api/save", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "The local database could not read the save." }),
      });
      return;
    }
    await route.continue();
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Local database unavailable" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry database connection" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Discard unreadable save and create new character" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "A life before the Jianghu" })).toHaveCount(0);
});
