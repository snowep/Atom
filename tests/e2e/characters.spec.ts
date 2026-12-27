import { expect, test } from "@playwright/test";

test("creates, saves, reloads a character and rolls a dice expression", async ({ page }) => {
  const characterName = "CI Wanderer " + String(Date.now());
  await page.goto("/characters");

  await page.getByRole("textbox", { name: "Character name" }).fill(characterName);
  await page.getByRole("textbox", { name: "Martial path" }).fill("Wanderer");
  await page.getByRole("button", { name: "Create character" }).click();

  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();
  await expect(page.getByText(/Character saved to the local world/)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();

  await page.getByRole("textbox", { name: "Dice expression" }).fill("4d6kh3");
  await page.getByRole("button", { name: "Roll dice" }).click();
  await expect(page.getByText(/Total: (?:[3-9]|1[0-8])/)).toBeVisible();
});
