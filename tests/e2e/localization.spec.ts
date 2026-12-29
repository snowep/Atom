import { expect, test } from "@playwright/test";

test("switches the application to Simplified Chinese and remembers the preference", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "简体中文" }).click();

  await expect(page.getByRole("heading", { name: "动态世界" })).toBeVisible();
  await expect(page.getByRole("link", { name: "进入动态世界" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "动态世界" })).toBeVisible();
});

test("localizes the playable world and inventory after switching to Simplified Chinese", async ({ page }) => {
  const characterName = "CI 中文角色 " + String(Date.now());
  await page.goto("/");
  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "简体中文" }).click();

  await page.goto("/characters");
  await page.getByRole("textbox", { name: "Character name" }).fill(characterName);
  await page.getByRole("button", { name: "Create character" }).click();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();

  await expect(page.getByRole("heading", { name: "装备与背包" })).toBeVisible();
  await page.getByRole("link", { name: "Enter the world" }).click();

  await expect(page.getByRole("heading", { name: "旅行", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "附近人物", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "采集", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "任务", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "背包", exact: true })).toBeVisible();
});
