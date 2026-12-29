import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { calculateArmorClass } from "@/game/rules/combat/armor-class";
import {
  EQUIPMENT_CATALOG,
  EquipmentItemIdSchema,
  type EquipmentItemDefinition,
  type EquipmentItemId,
  type EquipmentSlot,
  ITEM_ECONOMICS,
  type ItemEconomicProfile,
} from "@/game/items/catalog";
import { getDatabase } from "@/server/db";
import { characterInventory } from "@/server/db/schema";
import { loadCharacter } from "@/server/game/characters";

type GameDatabase = ReturnType<typeof getDatabase>;

const EquipmentSlotSchema = z.enum(["main-hand", "body", "off-hand"]).nullable();

export const CharacterInventoryRecordSchema = z.object({
  id: z.string().uuid(),
  characterId: z.string().uuid(),
  itemId: EquipmentItemIdSchema,
  quantity: z.number().int().min(1).max(9999),
  equippedSlot: EquipmentSlotSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
}).strict();

export type CharacterInventoryRecord = z.infer<typeof CharacterInventoryRecordSchema>;
export type InventoryItemView = CharacterInventoryRecord & { item: EquipmentItemDefinition & ItemEconomicProfile };
export type CharacterInventoryView = {
  items: InventoryItemView[];
  armorClass: number;
  totalWeightKg: number;
  totalValueCoins: number;
};

export class InventoryCharacterNotFoundError extends Error {
  constructor() {
    super("Character was not found.");
    this.name = "InventoryCharacterNotFoundError";
  }
}

export class InventoryItemNotFoundError extends Error {
  constructor() {
    super("The character does not own that item.");
    this.name = "InventoryItemNotFoundError";
  }
}

export class InventoryItemAlreadyOwnedError extends Error {
  constructor() {
    super("This non-stackable item is already in the character's inventory.");
    this.name = "InventoryItemAlreadyOwnedError";
  }
}

export class ItemNotEquippableError extends Error {
  constructor() {
    super("This item cannot be equipped.");
    this.name = "ItemNotEquippableError";
  }
}

export class InventoryQuantityError extends Error {
  constructor(message = "Inventory quantity is invalid.") {
    super(message);
    this.name = "InventoryQuantityError";
  }
}

function assertCharacterExists(characterId: string, db: GameDatabase): void {
  if (!loadCharacter(characterId, db)) throw new InventoryCharacterNotFoundError();
}

function mapInventoryRow(row: typeof characterInventory.$inferSelect): InventoryItemView {
  const itemId = EquipmentItemIdSchema.parse(row.itemId);
  const record = CharacterInventoryRecordSchema.parse({
    id: row.id,
    characterId: row.characterId,
    itemId,
    quantity: row.quantity,
    equippedSlot: row.equippedSlot,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
  return { ...record, item: { ...EQUIPMENT_CATALOG[itemId], ...ITEM_ECONOMICS[itemId] } };
}

function validateQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 9999) {
    throw new InventoryQuantityError("Quantity must be an integer between 1 and 9,999.");
  }
}

export function getCharacterInventory(
  characterId: string,
  db: GameDatabase = getDatabase(),
): CharacterInventoryView {
  const character = loadCharacter(characterId, db);
  if (!character) throw new InventoryCharacterNotFoundError();

  const items = db.select().from(characterInventory)
    .where(eq(characterInventory.characterId, characterId))
    .orderBy(desc(characterInventory.updatedAt))
    .all()
    .map(mapInventoryRow);

  const bodyItem = items.find((entry) => entry.equippedSlot === "body");
  const offHandItem = items.find((entry) => entry.equippedSlot === "off-hand");
  const armor = bodyItem?.item.armor;
  const shieldBonus = offHandItem?.item.shieldBonus ?? 0;
  const armorClass = calculateArmorClass({
    agilityScore: character.abilityScores.agility,
    ...(armor ? { armor } : {}),
    shieldBonus,
  }).total;

  const totalWeightKg = Number(items.reduce((total, entry) => total + entry.item.weightKg * entry.quantity, 0).toFixed(2));
  const totalValueCoins = items.reduce((total, entry) => total + entry.item.valueCoins * entry.quantity, 0);

  return { items, armorClass, totalWeightKg, totalValueCoins };
}

export function addInventoryItem(
  characterId: string,
  itemId: EquipmentItemId,
  quantity = 1,
  db: GameDatabase = getDatabase(),
): CharacterInventoryView {
  const validItemId = EquipmentItemIdSchema.parse(itemId);
  validateQuantity(quantity);
  const definition = EQUIPMENT_CATALOG[validItemId];
  if (!definition.stackable && quantity !== 1) {
    throw new InventoryQuantityError("This item is not stackable; add one at a time.");
  }
  assertCharacterExists(characterId, db);
  const now = new Date();

  db.transaction((tx) => {
    const existing = tx.select().from(characterInventory).where(and(
      eq(characterInventory.characterId, characterId),
      eq(characterInventory.itemId, validItemId),
    )).get();

    if (existing) {
      if (!definition.stackable) throw new InventoryItemAlreadyOwnedError();
      const nextQuantity = existing.quantity + quantity;
      validateQuantity(nextQuantity);
      tx.update(characterInventory).set({ quantity: nextQuantity, updatedAt: now })
        .where(eq(characterInventory.id, existing.id)).run();
      return;
    }

    tx.insert(characterInventory).values({
      id: randomUUID(),
      characterId,
      itemId: validItemId,
      quantity,
      equippedSlot: null,
      createdAt: now,
      updatedAt: now,
    }).run();
  });

  return getCharacterInventory(characterId, db);
}

export function equipInventoryItem(
  characterId: string,
  itemId: EquipmentItemId,
  db: GameDatabase = getDatabase(),
): CharacterInventoryView {
  const validItemId = EquipmentItemIdSchema.parse(itemId);
  assertCharacterExists(characterId, db);
  const definition = EQUIPMENT_CATALOG[validItemId];
  if (!definition.equipmentSlot) throw new ItemNotEquippableError();
  const now = new Date();

  db.transaction((tx) => {
    const item = tx.select().from(characterInventory).where(and(
      eq(characterInventory.characterId, characterId),
      eq(characterInventory.itemId, validItemId),
    )).get();
    if (!item) throw new InventoryItemNotFoundError();

    tx.update(characterInventory).set({ equippedSlot: null, updatedAt: now }).where(and(
      eq(characterInventory.characterId, characterId),
      eq(characterInventory.equippedSlot, definition.equipmentSlot!),
    )).run();

    tx.update(characterInventory).set({
      equippedSlot: definition.equipmentSlot as EquipmentSlot,
      updatedAt: now,
    }).where(eq(characterInventory.id, item.id)).run();
  });

  return getCharacterInventory(characterId, db);
}

export function unequipInventoryItem(
  characterId: string,
  itemId: EquipmentItemId,
  db: GameDatabase = getDatabase(),
): CharacterInventoryView {
  const validItemId = EquipmentItemIdSchema.parse(itemId);
  assertCharacterExists(characterId, db);
  db.transaction((tx) => {
    const item = tx.select().from(characterInventory).where(and(
      eq(characterInventory.characterId, characterId),
      eq(characterInventory.itemId, validItemId),
    )).get();
    if (!item) throw new InventoryItemNotFoundError();

    tx.update(characterInventory).set({ equippedSlot: null, updatedAt: new Date() })
      .where(eq(characterInventory.id, item.id)).run();
  });
  return getCharacterInventory(characterId, db);
}

export function removeInventoryItem(
  characterId: string,
  itemId: EquipmentItemId,
  quantity = 1,
  db: GameDatabase = getDatabase(),
): CharacterInventoryView {
  const validItemId = EquipmentItemIdSchema.parse(itemId);
  validateQuantity(quantity);
  assertCharacterExists(characterId, db);

  db.transaction((tx) => {
    const item = tx.select().from(characterInventory).where(and(
      eq(characterInventory.characterId, characterId),
      eq(characterInventory.itemId, validItemId),
    )).get();
    if (!item) throw new InventoryItemNotFoundError();
    if (quantity > item.quantity) {
      throw new InventoryQuantityError("Cannot remove more items than the character owns.");
    }

    if (quantity === item.quantity) {
      tx.delete(characterInventory).where(eq(characterInventory.id, item.id)).run();
    } else {
      tx.update(characterInventory).set({
        quantity: item.quantity - quantity,
        updatedAt: new Date(),
      }).where(eq(characterInventory.id, item.id)).run();
    }
  });

  return getCharacterInventory(characterId, db);
}
