import { expect, test } from "@playwright/test";
import { sameOriginApiHeaders } from "./helpers/requests";

test("buys a market item and restores the updated inventory after reload", async ({ page }) => {
  const characterName = "CI Market Trader " + String(Date.now());
  await page.goto("/characters");
  const apiHeaders = sameOriginApiHeaders(page);
  await page.getByRole("textbox", { name: "Character name" }).fill(characterName);
  await page.getByRole("button", { name: "Create character" }).click();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();

  const characterResponse = await page.request.get("/api/characters");
  const characterData = await characterResponse.json() as { characters: Array<{ id: string; name: string }> };
  const characterId = characterData.characters.find((character) => character.name === characterName)?.id;
  expect(characterId).toBeTruthy();

  await page.getByRole("link", { name: "Enter the world" }).click();
  await expect(page.getByRole("heading", { name: "Kaifeng", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Market and crafting" })).toBeVisible();

  await page.getByRole("button", { name: "Buy 1" }).first().click();
  await expect(page.getByText("Transaction completed. World time advanced.")).toBeVisible();
  await expect(page.getByText("Owned: 1", { exact: true })).toBeVisible();

  const addHerbs = await page.request.post("/api/characters/inventory", {
    data: { characterId, itemId: "herb-bundle", quantity: 2 },
    headers: apiHeaders,
  });
  expect(addHerbs.ok()).toBeTruthy();
  const addGinseng = await page.request.post("/api/characters/inventory", {
    data: { characterId, itemId: "mountain-ginseng", quantity: 1 },
    headers: apiHeaders,
  });
  expect(addGinseng.ok()).toBeTruthy();

  await page.reload();
  await page.getByRole("button", { name: "Craft Medicinal Salve" }).click();
  await expect(page.getByText("Transaction completed. World time advanced.")).toBeVisible();
  await expect(page.getByText("Medicinal Salve × 1", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Market and crafting" })).toBeVisible();
  await expect(page.getByText("Owned: 1", { exact: true })).toBeVisible();
  await expect(page.getByText("Medicinal Salve × 1", { exact: true })).toBeVisible();
});
