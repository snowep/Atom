import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDatabase, getDatabase } from "../../src/server/db";
import { createCharacter } from "../../src/server/game/characters";
import {
  addInventoryItem,
  equipInventoryItem,
  getCharacterInventory,
  InventoryItemAlreadyOwnedError,
  InventoryItemNotFoundError,
  InventoryQuantityError,
  ItemNotEquippableError,
  removeInventoryItem,
  unequipInventoryItem,
} from "../../src/server/game/inventory";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-inventory-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("persistent character inventory", () => {
  it("stacks supplies and removes only the requested quantity", () => {
    const character = createCharacter({ name: "Inventory Stack Tester" }, getDatabase());
    addInventoryItem(character.id, "travel-rations", 3, getDatabase());
    const afterAdd = addInventoryItem(character.id, "travel-rations", 2, getDatabase());
    expect(afterAdd.items.find((item) => item.itemId === "travel-rations")?.quantity).toBe(5);

    const afterRemove = removeInventoryItem(character.id, "travel-rations", 2, getDatabase());
    expect(afterRemove.items.find((item) => item.itemId === "travel-rations")?.quantity).toBe(3);
  });

  it("equips armor and a shield, recalculates AC, and replaces armor in the same slot", () => {
    const character = createCharacter({
      name: "Armor Equipment Tester",
      abilityScores: {
        physicalPower: 10,
        agility: 14,
        vitality: 10,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
    }, getDatabase());

    addInventoryItem(character.id, "chain-shirt", 1, getDatabase());
    addInventoryItem(character.id, "padded-armor", 1, getDatabase());
    addInventoryItem(character.id, "shield", 1, getDatabase());

    equipInventoryItem(character.id, "shield", getDatabase());
    const chainShirt = equipInventoryItem(character.id, "chain-shirt", getDatabase());
    expect(chainShirt.armorClass).toBe(17);

    const withPaddedArmor = equipInventoryItem(character.id, "padded-armor", getDatabase());
    expect(withPaddedArmor.armorClass).toBe(15);
    expect(withPaddedArmor.items.find((item) => item.itemId === "chain-shirt")?.equippedSlot).toBeNull();
    expect(withPaddedArmor.items.find((item) => item.itemId === "padded-armor")?.equippedSlot).toBe("body");

    const withShield = equipInventoryItem(character.id, "shield", getDatabase());
    expect(withShield.armorClass).toBe(15);
    const unequipped = unequipInventoryItem(character.id, "shield", getDatabase());
    expect(unequipped.armorClass).toBe(13);
  });

  it("allows only one equipped item per slot and removes an equipped item cleanly", () => {
    const character = createCharacter({ name: "Equipment Slot Tester" }, getDatabase());
    addInventoryItem(character.id, "straight-sword", 1, getDatabase());
    addInventoryItem(character.id, "spear", 1, getDatabase());

    const swordEquipped = equipInventoryItem(character.id, "straight-sword", getDatabase());
    expect(swordEquipped.items.find((item) => item.itemId === "straight-sword")?.equippedSlot).toBe("main-hand");

    const spearEquipped = equipInventoryItem(character.id, "spear", getDatabase());
    expect(spearEquipped.items.find((item) => item.itemId === "straight-sword")?.equippedSlot).toBeNull();
    expect(spearEquipped.items.find((item) => item.itemId === "spear")?.equippedSlot).toBe("main-hand");

    const removed = removeInventoryItem(character.id, "spear", 1, getDatabase());
    expect(removed.items.some((item) => item.itemId === "spear")).toBe(false);
  });

  it("rejects duplicate non-stackable items, stacked equipment, and equipment of supplies", () => {
    const character = createCharacter({ name: "Inventory Validation Tester" }, getDatabase());
    addInventoryItem(character.id, "straight-sword", 1, getDatabase());

    expect(() => addInventoryItem(character.id, "straight-sword", 1, getDatabase()))
      .toThrow(InventoryItemAlreadyOwnedError);
    expect(() => addInventoryItem(character.id, "shield", 2, getDatabase()))
      .toThrow(InventoryQuantityError);
    addInventoryItem(character.id, "herb-bundle", 1, getDatabase());
    expect(() => equipInventoryItem(character.id, "herb-bundle", getDatabase()))
      .toThrow(ItemNotEquippableError);
    expect(() => removeInventoryItem(character.id, "spear", 1, getDatabase()))
      .toThrow(InventoryItemNotFoundError);
  });

  it("reports rarity, unit weight, unit value, and correct carried totals", () => {
    const character = createCharacter({ name: "Item Economics Tester" }, getDatabase());
    addInventoryItem(character.id, "straight-sword", 1, getDatabase());
    addInventoryItem(character.id, "travel-rations", 3, getDatabase());

    const inventory = getCharacterInventory(character.id, getDatabase());
    expect(inventory.items.find((item) => item.itemId === "straight-sword")?.item.rarity).toBe("uncommon");
    expect(inventory.items.find((item) => item.itemId === "straight-sword")?.item.weightKg).toBe(1.5);
    expect(inventory.items.find((item) => item.itemId === "straight-sword")?.item.valueCoins).toBe(35);
    expect(inventory.totalWeightKg).toBe(3);
    expect(inventory.totalValueCoins).toBe(41);
  });

  it("persists inventory and equipped armor after reloading from SQLite", () => {
    const character = createCharacter({ name: "Inventory Reload Tester" }, getDatabase());
    addInventoryItem(character.id, "leather-armor", 1, getDatabase());
    equipInventoryItem(character.id, "leather-armor", getDatabase());

    const reloaded = getCharacterInventory(character.id, getDatabase());
    expect(reloaded.items.find((item) => item.itemId === "leather-armor")?.equippedSlot).toBe("body");
    expect(reloaded.armorClass).toBe(11);
  });
});
