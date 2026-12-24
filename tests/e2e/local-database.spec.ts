import { seedSave } from "./helpers";
import { expect, test } from "@playwright/test";
import { fresh, SAVE_KEY } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("the local save survives a fresh API read without browser storage", async ({ page, request }) => {
  const save = fresh("SQLite Browser Tester");
  const stored = await seedSave(request, save);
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
  const stored = await seedSave(request, databaseSave);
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


test("a stale save version returns 409 and preserves the newer snapshot", async ({ request }) => {
  const initial = fresh("Stale Version Tester");
  const latestBeforeWrite = await request.get("/api/save");
  expect(latestBeforeWrite.ok()).toBeTruthy();
  const expectedVersion = (await latestBeforeWrite.json()).updatedAt ?? 0;

  const initialWrite = await request.put("/api/save", {
    data: initial,
    headers: { "If-Match": String(expectedVersion) },
  });
  expect(initialWrite.ok()).toBeTruthy();
  const acceptedVersion = (await initialWrite.json()).updatedAt as number;

  const newer = { ...initial, coins: initial.coins + 50 };
  const newerWrite = await request.put("/api/save", {
    data: newer,
    headers: { "If-Match": String(acceptedVersion) },
  });
  expect(newerWrite.ok()).toBeTruthy();

  const stale = { ...initial, coins: initial.coins + 1 };
  const rejected = await request.put("/api/save", {
    data: stale,
    headers: { "If-Match": String(acceptedVersion) },
  });
  expect(rejected.status()).toBe(409);
  const conflict = await rejected.json();
  expect(conflict.expectedUpdatedAt).toBe(acceptedVersion);
  expect(conflict.actualUpdatedAt).toBeGreaterThan(acceptedVersion);

  const latest = await request.get("/api/save");
  const stored = await latest.json();
  expect(stored.save.coins).toBe(newer.coins);
  expect(stored.updatedAt).toBe(conflict.actualUpdatedAt);
});
