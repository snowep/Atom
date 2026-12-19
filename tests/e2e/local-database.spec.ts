import { expect, test } from "@playwright/test";
import { fresh } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("the local save survives a fresh API read without browser storage", async ({ page, request }) => {
  const save = fresh("SQLite Browser Tester");
  const stored = await request.put("/api/save", { data: save });
  expect(stored.ok()).toBeTruthy();

  await page.goto("/");
  await expect(page.getByText("SQLite Browser Tester", { exact: true }).first()).toBeVisible();

  await page.evaluate(() => localStorage.removeItem("jianghu-local-save-v1"));
  await page.reload();
  await expect(page.getByText("SQLite Browser Tester", { exact: true }).first()).toBeVisible();

  const loaded = await request.get("/api/save");
  expect((await loaded.json()).save.name).toBe("SQLite Browser Tester");
});
