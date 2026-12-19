import { expect, test } from "@playwright/test";
import { fresh, SAVE_KEY } from "../../src/jianghu/engine";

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

test("a newer browser backup takes precedence over an older SQLite snapshot", async ({ page, request }) => {
  const databaseSave = fresh("Database Copy");
  const stored = await request.put("/api/save", { data: databaseSave });
  expect(stored.ok()).toBeTruthy();

  const browserSave = fresh("Browser Recovery Copy");
  await page.addInitScript(
    ({ key, timestampKey, raw }) => {
      localStorage.setItem(key, raw);
      localStorage.setItem(timestampKey, String(Date.now() + 60_000));
    },
    { key: SAVE_KEY, timestampKey: `${SAVE_KEY}:updated-at`, raw: JSON.stringify(browserSave) },
  );
  await page.goto("/");
  await expect(page.getByText("Browser Recovery Copy", { exact: true }).first()).toBeVisible();
  await expect.poll(async () => (await (await request.get("/api/save")).json()).save.name).toBe("Browser Recovery Copy");
});
