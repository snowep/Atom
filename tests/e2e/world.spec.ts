import { expect, test } from "@playwright/test";

test("world dashboard loads the seeded living world", async ({ page }) => {
  await page.goto("/world");

  await expect(page.getByRole("heading", { name: "The Central Plains" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Locations and resources" })).toBeVisible();
  await expect(page.getByText("Li Xue", { exact: true })).toBeVisible();
  await expect(page.getByText("Iron Crane Sect", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Advance 6 world hours" })).toBeEnabled();
});
