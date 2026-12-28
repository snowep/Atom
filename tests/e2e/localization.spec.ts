import { expect, test } from "@playwright/test";

test("switches the application to Simplified Chinese and remembers the preference", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "简体中文" }).click();

  await expect(page.getByRole("heading", { name: "动态世界" })).toBeVisible();
  await expect(page.getByRole("button", { name: "进入动态世界" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "动态世界" })).toBeVisible();
});
