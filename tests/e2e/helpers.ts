import type { APIRequestContext, Page } from "@playwright/test";
import type { Save } from "../../src/jianghu/engine";

/** Complete the default seven-stage character creation flow. The name field must be filled first. */
export async function beginJourney(page: Page): Promise<void> {
  for (let index = 0; index < 6; index += 1) {
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page.getByRole("button", { name: "Begin your journey" }).click();
}

/** Open the mobile drawer; desktop navigation is permanently visible. */
export async function openNavigation(page: Page): Promise<void> {
  const trigger = page.getByRole("button", { name: "Open navigation" });
  if (await trigger.isVisible()) {
    await trigger.click();
    return;
  }
  await page.getByRole("button", { name: "World", exact: true }).waitFor({ state: "visible" });
}


/** Clear the local database with the snapshot version read immediately before deletion. */
export async function resetSave(request: APIRequestContext) {
  const current = await request.get("/api/save");
  let updatedAt = 0;
  if (current.ok()) {
    const payload = await current.json() as { updatedAt?: number };
    updatedAt = payload.updatedAt ?? 0;
  } else if (current.status() !== 409) {
    throw new Error("Failed to read the database version before clearing test data.");
  }
  return request.delete("/api/save", {
    headers: { "If-Match": String(updatedAt) },
  });
}

/** Persist a test save with the current database snapshot version. */
export async function seedSave(request: APIRequestContext, save: Save) {
  const current = await request.get("/api/save");
  if (!current.ok()) throw new Error("Failed to read the database version before seeding test data.");
  const payload = await current.json() as { updatedAt?: number };
  return request.put("/api/save", {
    data: save,
    headers: { "If-Match": String(payload.updatedAt ?? 0) },
  });
}
