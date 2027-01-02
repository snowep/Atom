import { expect, test } from "@playwright/test";
import { ensureNpcAtLocation, ensureResourceQuantity } from "./helpers/world";
import { sameOriginApiHeaders } from "./helpers/requests";

test("completes the first-playable world, economy, crafting, equipment, and encounter loop", async ({ page }) => {
  await page.goto("/");
  const origin = new URL(page.url()).origin;
  await ensureNpcAtLocation(page.request, "npc-li-xue", "loc-kaifeng", origin);
  await ensureResourceQuantity(page.request, "wild-herb", 12, origin);
  const characterName = "CI First Playable " + String(Date.now());
  await page.goto("/characters");
  const apiHeaders = sameOriginApiHeaders(page);
  const characterNameInput = page.getByRole("textbox", { name: "Character name" });
  await expect(characterNameInput).toBeEnabled();
  await characterNameInput.fill(characterName);
  await page.getByRole("button", { name: "Create character" }).click();
  await expect(page.getByRole("heading", { name: characterName, exact: true })).toBeVisible();

  const charactersResponse = await page.request.get("/api/characters");
  const charactersData = await charactersResponse.json() as { characters: Array<{ id: string; name: string }> };
  const characterId = charactersData.characters.find((character) => character.name === characterName)?.id;
  expect(characterId).toBeTruthy();

  await page.getByRole("link", { name: "Enter the world" }).click();
  await expect(page.getByRole("heading", { name: "Kaifeng", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ask about work" }).click();
  await expect(page.getByText(/gather three wild herbs/)).toBeVisible();

  const groveCard = page.locator(".MuiCard-root").filter({ hasText: "Whispering Bamboo Grove" });
  await groveCard.getByRole("button", { name: "Travel · 2 hours" }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Grove", exact: true })).toBeVisible();
  const herbCard = page.locator(".MuiCard-root").filter({ hasText: "wild herb" });
  const gatherButton = herbCard.getByRole("button", { name: "Gather 1 · 1 hour" });
  await gatherButton.click();
  await gatherButton.click();
  await gatherButton.click();
  await expect(page.getByText("3 / 3 · Reward: 25 copper")).toBeVisible();

  const cityCard = page.locator(".MuiCard-root").filter({ hasText: "Kaifeng" });
  await cityCard.getByRole("button", { name: "Travel · 2 hours" }).click();
  await expect(page.getByRole("heading", { name: "Kaifeng", exact: true }).first()).toBeVisible();
  await ensureNpcAtLocation(page.request, "npc-li-xue", "loc-kaifeng", new URL(page.url()).origin);
  const turnInButton = page.getByRole("button", { name: "Turn in: A Herbalist's Request" });
  await expect(turnInButton).toBeVisible();
  await turnInButton.click();
  await expect(page.getByText("75 copper").first()).toBeVisible();
  await expect(page.getByText("Herb Bundle × 3")).toHaveCount(0);

  await page.getByRole("button", { name: "Buy 1" }).first().click();
  await expect(page.getByText("Transaction completed. World time advanced.")).toBeVisible();
  await page.getByRole("button", { name: "Sell 1" }).first().click();
  const afterSale = await page.request.get("/api/economy?characterId=" + characterId);
  const afterSaleData = await afterSale.json() as { economy: { recentTransactions: Array<{ eventType: string }> } };
  expect(afterSaleData.economy.recentTransactions.some((event) => event.eventType === "sell")).toBeTruthy();

  const tradeEconomy = await page.request.get("/api/economy?characterId=" + characterId);
  const tradeData = await tradeEconomy.json() as { economy: { player: { currency: number }; markets: Array<{ itemId: string; stock: number; unitPrice: number }> } };
  const weapon = tradeData.economy.markets
    .filter((item) => ["straight-sword", "spear", "wooden-staff", "shortbow"].includes(item.itemId)
      && item.stock > 0 && item.unitPrice <= tradeData.economy.player.currency)
    .sort((left, right) => left.unitPrice - right.unitPrice)[0];
  expect(weapon).toBeTruthy();
  const weaponId = weapon.itemId;
  const weaponPurchase = await page.request.post("/api/economy/buy", {
    data: { characterId, actionId: crypto.randomUUID(), itemId: weaponId, quantity: 1 },
    headers: apiHeaders,
  });
  expect(weaponPurchase.ok()).toBeTruthy();
  const equipSword = await page.request.patch("/api/characters/inventory", {
    data: { characterId, itemId: weaponId, equipped: true },
    headers: apiHeaders,
  });
  expect(equipSword.ok()).toBeTruthy();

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
  const equippedResponse = await page.request.get("/api/characters/inventory?characterId=" + characterId);
  const equippedData = await equippedResponse.json() as { inventory: { items: Array<{ itemId: string; equippedSlot: string | null }> } };
  expect(equippedData.inventory.items.find((item) => item.itemId === weaponId)?.equippedSlot).toBe("main-hand");

  const returnToGrove = page.locator(".MuiCard-root").filter({ hasText: "Whispering Bamboo Grove" });
  await returnToGrove.getByRole("button", { name: "Travel · 2 hours" }).click();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Grove", exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Challenge the local threat" }).click();
  await expect(page.getByRole("heading", { name: /Bandit/ }).first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Whispering Bamboo Grove", exact: true }).first()).toBeVisible();
  await expect(page.getByText("Medicinal Salve × 1", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Bandit/ }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "A Herbalist's Request" })).toBeVisible();
});
