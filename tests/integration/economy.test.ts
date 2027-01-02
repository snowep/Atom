import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDatabase, getDatabase } from "@/server/db";
import { characterWorldStates } from "@/server/db/schema";
import { addInventoryItem, equipInventoryItem, getCharacterInventory } from "@/server/game/inventory";
import { createCharacter } from "@/server/game/characters";
import { getPlayerWorldSnapshot } from "@/server/game/player-world";
import { advanceWorldHours } from "@/server/game/world";
import { buyMarketItem, craftItem, EconomyError, getEconomySnapshot, sellMarketItem } from "@/server/game/economy";

let dataDirectory = "";
beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-economy-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});
afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("persistent local market and crafting", () => {
  it("buys and sells against stock, applies dynamic prices, and makes retries idempotent", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Economy Market Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    const initial = getEconomySnapshot(character.id, db);
    const herbs = initial.markets.find((item) => item.itemId === "dried-herb-bundle");
    expect(herbs).toBeDefined();
    expect(initial.player.currency).toBe(50);

    const buyActionId = "d14a9b18-9b4d-49fd-a18b-0eebf8c78e10";
    const bought = buyMarketItem({
      characterId: character.id, actionId: buyActionId, itemId: "dried-herb-bundle", quantity: 2,
    }, db);
    expect(bought.player.currency).toBeLessThan(initial.player.currency - herbs!.unitPrice);
    expect(bought.inventory.find((item) => item.itemId === "dried-herb-bundle")?.quantity).toBe(2);
    expect(bought.markets.find((item) => item.itemId === "dried-herb-bundle")!.stock).toBeLessThanOrEqual(herbs!.stock - 1);

    const replay = buyMarketItem({
      characterId: character.id, actionId: buyActionId, itemId: "dried-herb-bundle", quantity: 2,
    }, db);
    expect(replay.player.currency).toBe(bought.player.currency);
    expect(replay.inventory.find((item) => item.itemId === "dried-herb-bundle")?.quantity).toBe(2);

    expect(() => sellMarketItem({ characterId: character.id, actionId: buyActionId, itemId: "dried-herb-bundle", quantity: 2 }, db)).toThrow(EconomyError);

    const sold = sellMarketItem({
      characterId: character.id, actionId: "f49d0a14-9476-4d1b-bf7f-f165d9a0c111",
      itemId: "dried-herb-bundle", quantity: 2,
    }, db);
    expect(sold.player.currency).toBeGreaterThan(bought.player.currency);
    expect(sold.player.currency).toBeLessThanOrEqual(initial.player.currency);
    expect(sold.inventory.find((item) => item.itemId === "dried-herb-bundle")).toBeUndefined();
    expect(sold.markets.find((item) => item.itemId === "dried-herb-bundle")!.stock).toBeGreaterThan(
      bought.markets.find((item) => item.itemId === "dried-herb-bundle")!.stock,
    );

    expect(() => buyMarketItem({
      characterId: character.id, actionId: "d3e6b012-5b53-4f0f-9a5c-20cc2b7fbd22",
      itemId: "iron-ingot", quantity: 3,
    }, db)).toThrow(EconomyError);
    expect(getEconomySnapshot(character.id, db).player.currency).toBe(sold.player.currency);
  });

  it("crafts a versioned recipe atomically, advances world time, and does not duplicate output on retry", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Economy Craft Tester" }, db);
    const beforeWorld = getPlayerWorldSnapshot(character.id, db);
    addInventoryItem(character.id, "herb-bundle", 2, db);
    addInventoryItem(character.id, "mountain-ginseng", 1, db);
    const before = getEconomySnapshot(character.id, db);
    expect(before.recipes.find((recipe) => recipe.id === "medicinal-salve")?.available).toBe(true);

    const actionId = "dbdf3c12-0f9f-4b50-8f14-68ac92f5bb24";
    const crafted = craftItem({ characterId: character.id, actionId, recipeId: "medicinal-salve" }, db);
    expect(crafted.inventory.find((item) => item.itemId === "medicinal-salve")?.quantity).toBe(1);
    expect(crafted.inventory.find((item) => item.itemId === "herb-bundle")).toBeUndefined();
    expect(crafted.inventory.find((item) => item.itemId === "mountain-ginseng")).toBeUndefined();

    const replay = craftItem({ characterId: character.id, actionId, recipeId: "medicinal-salve" }, db);
    expect(replay.inventory.find((item) => item.itemId === "medicinal-salve")?.quantity).toBe(1);
    const afterWorld = getPlayerWorldSnapshot(character.id, db);
    expect(afterWorld.world.clockHour).toBe(beforeWorld.world.clockHour + 1);

    addInventoryItem(character.id, "iron-sand", 3, db);
    const beforeIron = getPlayerWorldSnapshot(character.id, db);
    const ironCraft = craftItem({
      characterId: character.id, actionId: "a8bbf00c-33a0-4bd1-9b6d-5cdbef63a778", recipeId: "iron-ingot",
    }, db);
    expect(ironCraft.inventory.find((item) => item.itemId === "iron-ingot")?.quantity).toBe(1);
    const afterIron = getPlayerWorldSnapshot(character.id, db);
    expect(afterIron.world.clockHour).toBe(beforeIron.world.clockHour + 2);

    expect(() => craftItem({
      characterId: character.id, actionId: "9cde65a8-1a66-4d64-a54c-0ef9fb4c5c66", recipeId: "medicinal-salve",
    }, db)).toThrow(EconomyError);
    expect(getEconomySnapshot(character.id, db).inventory.find((item) => item.itemId === "medicinal-salve")?.quantity).toBe(1);
  });
  it("changes market stock through real NPC production, not time-based restocking", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Market Restock Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    const before = getEconomySnapshot(character.id, db);
    const item = before.markets.find((entry) => entry.itemId === "travel-rations");
    expect(item).toBeDefined();
    // Advance across the next herbalist work shift; unrelated goods must not restock.
    advanceWorldHours(24, db);
    const after = getEconomySnapshot(character.id, db);
    expect(after.markets.find((entry) => entry.itemId === "travel-rations")!.stock).toBeGreaterThan(item!.stock);
    const weaponBefore = before.markets.find((entry) => entry.itemId === "straight-sword");
    const weaponAfter = after.markets.find((entry) => entry.itemId === "straight-sword");
    expect(weaponBefore).toBeDefined();
    expect(weaponAfter?.stock).toBe(weaponBefore!.stock);
  });

  it("stocks starter weapons and allows a purchased weapon to be equipped", () => {
    const db = getDatabase();
    const character = createCharacter({ name: "Economy Equipment Tester" }, db);
    getPlayerWorldSnapshot(character.id, db);
    db.update(characterWorldStates).set({ currency: 200 })
      .where(eq(characterWorldStates.characterId, character.id)).run();
    const market = getEconomySnapshot(character.id, db);
    const sword = market.markets.find((item) => item.itemId === "straight-sword");
    expect(sword).toMatchObject({ stackable: false });
    expect(sword!.stock).toBeGreaterThan(0);

    const purchased = buyMarketItem({
      characterId: character.id, actionId: "a3d6b2c0-6c8a-49c7-9a75-40db4a7e2b65",
      itemId: "straight-sword", quantity: 1,
    }, db);
    expect(purchased.player.currency).toBe(200 - sword!.unitPrice);
    equipInventoryItem(character.id, "straight-sword", db);
    expect(getCharacterInventory(character.id, db).items.find((item) => item.itemId === "straight-sword")?.equippedSlot).toBe("main-hand");
    expect(() => sellMarketItem({
      characterId: character.id, actionId: "cc1b15d0-95e8-4e84-96db-ff2bb52a9a01",
      itemId: "straight-sword", quantity: 1,
    }, db)).toThrow(EconomyError);
  });
});
