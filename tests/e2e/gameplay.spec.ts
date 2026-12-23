import { expect, test } from "@playwright/test";
import { beginJourney, openNavigation } from "./helpers";
import { fresh } from "../../src/jianghu/engine";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("/api/save");
  if (!response.ok()) throw new Error("Failed to reset the local database for this browser test.");
});

test("narrative-first DM, map travel, training, stats and chronicle remain usable", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("World Tester");
  await beginJourney(page);

  await expect(page.getByRole("heading", { name: "Willowbank Village", level: 1 })).toBeVisible();
  await expect(page.getByText(/You are World Tester/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "People here" })).toBeVisible();
  await expect(page.getByText("Lin Yueqin", { exact: true }).first()).toBeVisible();

  const command = page.getByRole("textbox", { name: "Describe your action" });
  await command.fill("travel to the bamboo forest");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Forest", level: 1 })).toBeVisible();

  await command.fill("train martial basics");
  await page.getByRole("button", { name: "Submit action" }).click();
  await expect(page.getByRole("alert").last()).toBeVisible();
  await expect(page.getByRole("alert").last()).not.toContainText(/cannot resolve/i);

  await openNavigation(page);
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByText(/Unarmed Combat/)).toBeVisible();
  await openNavigation(page);
  await page.getByRole("button", { name: "Stories", exact: true }).click();
  await expect(page.getByRole("heading", { name: "The Missing Herbalist" }).first()).toBeVisible();
  await expect(page.getByText(/One rescue\. One dangerous path\. Your decisions, checks, and consequences persist in the same world\./)).toBeVisible();
  await openNavigation(page);
  await page.getByRole("button", { name: "Chronicle", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Chronicle" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Forest", level: 1 })).toBeVisible();
  await expect(page.getByText("World Tester", { exact: true }).first()).toBeVisible();
});

test("initial render and primary tabs do not emit hydration errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|did not match|server rendered/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  await page.goto("/");
  await page.getByLabel("Character name").fill("Hydration Tester");
  await beginJourney(page);
  await openNavigation(page);
  await page.getByRole("button", { name: "Stories" }).click();
  await openNavigation(page);
  await page.getByRole("button", { name: "Chronicle" }).click();
  expect(errors).toEqual([]);
});

test("legacy browser save migrates without losing the character", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Character name").fill("Legacy Wanderer");
  await beginJourney(page);
  const legacy = { ...fresh("Legacy Wanderer"), version: 8 };
  delete (legacy.quests as Partial<typeof legacy.quests>)["herbalist-brew"];
  delete (legacy.quests as Partial<typeof legacy.quests>)["sect-duel"];
  delete (legacy.quests as Partial<typeof legacy.quests>)["shrine-inscription"];
  await page.evaluate((raw) => localStorage.setItem("jianghu-local-save-v1", raw), JSON.stringify(legacy));
  await page.reload();
  await expect(page.getByText("Legacy Wanderer", { exact: true }).first()).toBeVisible();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("jianghu-local-save-v1") || "{}").version)).toBe(18);
});
