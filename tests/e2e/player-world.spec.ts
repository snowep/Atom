import { expect, test } from "@playwright/test";
import { ensureNpcAtLocation, ensureResourceQuantity } from "./helpers/world";
import { sameOriginApiHeaders } from "./helpers/requests";

test("completes the first player exploration and herb quest loop", async ({ page }) => {
  await page.goto("/");
  const origin = new URL(page.url()).origin;
  await ensureNpcAtLocation(page.request, "npc-li-xue", "loc-kaifeng", origin);
  await ensureResourceQuantity(page.request, "wild-herb", 12, origin);
  const characterName = "CI Murim Traveler " + String(Date.now());
  await page.goto("/characters");
  const apiHeaders = sameOriginApiHeaders(page);
  await page.getByRole("textbox", { name: "Character name" }).fill(characterName);
  await page.getByRole("button", { name: "Create character" }).click();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Enter the world" }).click();
  await expect(page.getByRole("heading", { name: "Kaifeng", exact: true })).toBeVisible();
  await expect(page.getByText("Li Xue", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ask about work" }).click();
  await expect(page.getByText(/gather three wild herbs/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "A Herbalist's Request" })).toBeVisible();

  const groveCard = page.locator(".MuiCard-root").filter({ hasText: "Whispering Bamboo Grove" });
  await groveCard.getByRole("button", { name: "Travel · 2 hours" }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Grove", exact: true })).toBeVisible();

  const herbCard = page.locator(".MuiCard-root").filter({ hasText: "wild herb" });
  const gatherButton = herbCard.getByRole("button", { name: "Gather 1 · 1 hour" });
  await gatherButton.click();
  await gatherButton.click();
  await gatherButton.click();

  await expect(page.getByText("3 / 3 · Reward: 25 copper")).toBeVisible();
  await expect(page.getByText("50 copper").first()).toBeVisible();
  await expect(page.getByText("Herb Bundle × 3")).toBeVisible();

  const cityCard = page.locator(".MuiCard-root").filter({ hasText: "Kaifeng" });
  await cityCard.getByRole("button", { name: "Travel · 2 hours" }).click();
  await expect(page.getByRole("heading", { name: "Kaifeng", exact: true }).first()).toBeVisible();
  await ensureNpcAtLocation(page.request, "npc-li-xue", "loc-kaifeng", new URL(page.url()).origin);
  const turnInButton = page.getByRole("button", { name: "Turn in: A Herbalist's Request" });
  await expect(turnInButton).toBeVisible();
  await turnInButton.click();
  await expect(page.getByText("75 copper").first()).toBeVisible();
  await expect(page.getByText("Herb Bundle × 3")).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Kaifeng", exact: true }).first()).toBeVisible();
  await expect(page.getByText("completed", { exact: true })).toBeVisible();
  await expect(page.getByText("Herb Bundle × 3")).toHaveCount(0);
  await expect(page.getByText("75 copper").first()).toBeVisible();

  const characterResponse = await page.request.get("/api/characters");
  const characterData = await characterResponse.json() as { characters: Array<{ id: string; name: string }> };
  const characterId = characterData.characters.find((character) => character.name === characterName)?.id;
  expect(characterId).toBeTruthy();
  const addWeapon = await page.request.post("/api/characters/inventory", {
    data: { characterId, itemId: "straight-sword", quantity: 1 },
    headers: apiHeaders,
  });
  expect(addWeapon.ok()).toBeTruthy();
  const equipWeapon = await page.request.patch("/api/characters/inventory", {
    data: { characterId, itemId: "straight-sword", equipped: true },
    headers: apiHeaders,
  });
  expect(equipWeapon.ok()).toBeTruthy();

  const groveReturnCard = page.locator(".MuiCard-root").filter({ hasText: "Whispering Bamboo Grove" });
  await groveReturnCard.getByRole("button", { name: "Travel · 2 hours" }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Grove", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Challenge the local threat" }).click();
  await expect(page.getByRole("heading", { name: "Bamboo Grove Bandit" })).toBeVisible();
  await page.getByRole("button", { name: "Attack with Straight Sword" }).click();
  await expect(page.getByText(/You hit Bamboo Grove Bandit|Your attack misses Bamboo Grove Bandit/)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Bamboo Grove Bandit" })).toBeVisible();
  await expect(page.getByText(/You hit Bamboo Grove Bandit|Your attack misses Bamboo Grove Bandit/)).toBeVisible();
});
