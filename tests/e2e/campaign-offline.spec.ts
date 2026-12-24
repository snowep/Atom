import { resetSave } from "./helpers";
import { expect, test } from "@playwright/test";
import { fresh, SAVE_KEY } from "../../src/jianghu/engine";

test("local solo mode remains usable when cloud account storage is not configured", async ({ page, request }) => {
  await resetSave(request);
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), { key: SAVE_KEY, raw: JSON.stringify(fresh("Offline Party Tester")) });
  const campaigns = await request.get("/api/campaigns");
  expect([401, 503]).toContain(campaigns.status());
  const cloudCharacters = await request.get("/api/cloud/characters");
  expect([401, 503]).toContain(cloudCharacters.status());
  await page.goto("/");
  await expect(page.getByText("Kaifeng (Dongjing / Bianjing)", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("SOLO MODE", { exact: true })).toBeVisible();
});
