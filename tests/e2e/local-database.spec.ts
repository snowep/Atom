import { resetSave, seedSave } from "./helpers";
import { expect, test } from "@playwright/test";
import { fresh, SAVE_KEY } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await resetSave(request);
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


test("save writes without a snapshot version are rejected", async ({ request }) => {
  const rejected = await request.put("/api/save", { data: fresh("Unversioned Write") });
  expect(rejected.status()).toBe(428);
  const current = await request.get("/api/save");
  expect((await current.json()).save).toBeNull();
});

test("a stale gameplay tab stops autosaving and can reload the latest journey", async ({ page, request }) => {
  const save = fresh("Stale Tab UI Tester");
  save.livingWorld.questBranches.herbalist = "willowbank-attacked";
  save.livingWorld.npcStatus.lin = "dead";
  save.livingWorld.actors.lin.status = "dead";
  save.livingWorld.actors.lin.health = 0;
  save.livingWorld.actors.lin.present = false;
  save.livingWorld.npcStatus.herbalist = "missing";
  save.livingWorld.actors.herbalist.status = "missing";
  save.livingWorld.actors.herbalist.present = false;
  save.flags = [...new Set([...save.flags, "world-quest-branch:herbalist:willowbank-attacked"])];
  const seeded = await seedSave(request, save);
  expect(seeded.ok()).toBeTruthy();

  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Willowbank aftermath" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Rest", exact: true })).toBeEnabled();
  await page.waitForTimeout(800);

  const current = await request.get("/api/save");
  const currentPayload = await current.json();
  const expectedVersion = currentPayload.updatedAt as number;
  const latest = { ...currentPayload.save, coins: currentPayload.save.coins + 50 };
  const externalWrite = await request.put("/api/save", {
    data: latest,
    headers: { "If-Match": String(expectedVersion) },
  });
  expect(externalWrite.ok()).toBeTruthy();

  await page.getByRole("button", { name: "Rest", exact: true }).click();
  await expect(page.getByRole("button", { name: "Reload latest save" })).toBeVisible({ timeout: 15_000 });
  const protectedSave = await request.get("/api/save");
  expect((await protectedSave.json()).save.coins).toBe(latest.coins);

  await page.getByRole("button", { name: "Reload latest save" }).click();
  await expect(page.getByText("Latest saved journey reloaded.")).toBeVisible();
  const browserCopy = await page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as { coins: number } : null;
  }, SAVE_KEY);
  expect(browserCopy?.coins).toBe(latest.coins);
});


test("clearing a save without its snapshot version is rejected", async ({ request }) => {
  const rejected = await request.delete("/api/save");
  expect(rejected.status()).toBe(428);
  expect((await (await request.get("/api/save")).json()).save).toBeNull();
});
