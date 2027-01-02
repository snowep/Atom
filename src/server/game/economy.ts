import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { CRAFTING_RECIPES } from "@/game/items/recipes";
import { EquipmentItemIdSchema, EQUIPMENT_CATALOG, type EquipmentItemId, type ItemUseEffect } from "@/game/items/catalog";
import { rollDiceExpression } from "@/game/rules/dice";
import type { RandomSource } from "@/game/rules/dice/random";
import { calculateMarketPrice } from "@/game/world/simulation";
import { getDatabase } from "@/server/db";
import {
  characterEconomyEvents, characterEncounters, characterHealth, characterInventory, characterWorldStates, worldMarkets,
} from "@/server/db/schema";
import { getPlayerWorldSnapshot } from "@/server/game/player-world";
import { recordWorldEventTx } from "@/server/game/world/events";
import { advanceQuestProgressTx } from "@/server/game/quests";
import { runWorldAction } from "@/server/game/world";
import { applyRolledHealingTx, getCharacterHealth } from "@/server/game/health";

type GameDatabase = ReturnType<typeof getDatabase>;
type Tx = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

const ActionIdSchema = z.string().uuid();
const ItemActionSchema = z.object({
  characterId: z.string().uuid(),
  actionId: ActionIdSchema,
  itemId: EquipmentItemIdSchema,
  quantity: z.number().int().min(1).max(99).default(1),
}).strict();
const UseActionSchema = z.object({
  characterId: z.string().uuid(),
  actionId: ActionIdSchema,
  itemId: EquipmentItemIdSchema,
}).strict();
const CraftActionSchema = z.object({
  characterId: z.string().uuid(),
  actionId: ActionIdSchema,
  recipeId: z.string().min(1).max(80),
}).strict();

export class EconomyError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "EconomyError";
  }
}

export type EconomySnapshot = {
  player: { characterId: string; locationId: string; locationName: string; currency: number };
  markets: Array<{ itemId: EquipmentItemId; name: string; stackable: boolean; stock: number; unitPrice: number; sellPrice: number }>;
  inventory: Array<{ itemId: EquipmentItemId; name: string; quantity: number; equippedSlot: string | null; useEffect?: ItemUseEffect }>;
  recipes: Array<{
    id: string; version: number; name: string; description: string; station: string;
    available: boolean; missingIngredients: string[];
    ingredients: Array<{ itemId: EquipmentItemId; name: string; quantity: number }>;
    output: { itemId: EquipmentItemId; name: string; quantity: number };
  }>;
  recentTransactions: Array<{ id: string; eventType: string; createdAt: string; payload: unknown }>;
};

type RequestPayload = Record<string, string | number>;
class EconomyReplaySignal extends Error {}

function inventoryQuantity(tx: Tx, characterId: string, itemId: EquipmentItemId): number {
  return tx.select().from(characterInventory).where(and(
    eq(characterInventory.characterId, characterId), eq(characterInventory.itemId, itemId),
  )).get()?.quantity ?? 0;
}

function addInventoryTx(tx: Tx, characterId: string, itemId: EquipmentItemId, quantity: number, now: Date): void {
  const definition = EQUIPMENT_CATALOG[itemId];
  if (!definition.stackable && quantity !== 1) throw new EconomyError("Non-stackable items can only be added one at a time.");
  const existing = tx.select().from(characterInventory).where(and(
    eq(characterInventory.characterId, characterId), eq(characterInventory.itemId, itemId),
  )).get();
  if (existing) {
    if (!definition.stackable) throw new EconomyError("You already own this equipment.", 409);
    if (existing.quantity + quantity > 9999) throw new EconomyError("Inventory stack limit would be exceeded.");
    tx.update(characterInventory).set({ quantity: existing.quantity + quantity, updatedAt: now })
      .where(eq(characterInventory.id, existing.id)).run();
  } else {
    tx.insert(characterInventory).values({
      id: randomUUID(), characterId, itemId, quantity, equippedSlot: null, createdAt: now, updatedAt: now,
    }).run();
  }
}

function removeInventoryTx(tx: Tx, characterId: string, itemId: EquipmentItemId, quantity: number, now: Date): void {
  const item = tx.select().from(characterInventory).where(and(
    eq(characterInventory.characterId, characterId), eq(characterInventory.itemId, itemId),
  )).get();
  if (!item || item.quantity < quantity) throw new EconomyError("You do not have enough " + EQUIPMENT_CATALOG[itemId].name + ".", 409);
  if (item.equippedSlot !== null) throw new EconomyError("Unequip this item before selling or consuming it.", 409);
  if (item.quantity === quantity) tx.delete(characterInventory).where(eq(characterInventory.id, item.id)).run();
  else tx.update(characterInventory).set({ quantity: item.quantity - quantity, updatedAt: now })
    .where(eq(characterInventory.id, item.id)).run();
}

function readPayload(value: string): { request?: RequestPayload } {
  try { return JSON.parse(value) as { request?: RequestPayload }; }
  catch { throw new Error("Stored economy event payload is invalid."); }
}

function findReplay(characterId: string, actionId: string, eventType: "buy" | "sell" | "craft" | "use", request: RequestPayload, db: GameDatabase): boolean {
  const existing = db.select().from(characterEconomyEvents)
    .where(eq(characterEconomyEvents.actionId, actionId)).get();
  if (!existing) return false;
  if (existing.characterId !== characterId || existing.eventType !== eventType
    || JSON.stringify(readPayload(existing.payload).request) !== JSON.stringify(request)) {
    throw new EconomyError("This action ID has already been used for a different transaction.", 409);
  }
  return true;
}

function executeEconomyAction(
  characterId: string,
  actionId: string,
  eventType: "buy" | "sell" | "craft" | "use",
  request: RequestPayload,
  apply: (tx: Tx, world: { id: string; clockHour: number }, now: Date) => { title: string; description: string; result: unknown },
  db: GameDatabase,
  now: Date,
  hours = 1,
): EconomySnapshot {
  getPlayerWorldSnapshot(characterId, db, now);
  if (findReplay(characterId, actionId, eventType, request, db)) return getEconomySnapshot(characterId, db);
  try {
    runWorldAction(hours, (tx, world) => {
      const duplicate = tx.select().from(characterEconomyEvents).where(eq(characterEconomyEvents.actionId, actionId)).get();
      if (duplicate) {
        if (duplicate.characterId !== characterId || duplicate.eventType !== eventType
          || JSON.stringify(readPayload(duplicate.payload).request) !== JSON.stringify(request)) {
          throw new EconomyError("This action ID has already been used for a different transaction.", 409);
        }
        throw new EconomyReplaySignal();
      }
      const result = apply(tx, world, now);
      tx.insert(characterEconomyEvents).values({
        id: randomUUID(), characterId, actionId, eventType,
        payload: JSON.stringify({ request, result: result.result }), createdAt: now,
      }).run();
      recordWorldEventTx(tx, {
        worldId: world.id,
        locationId: tx.select().from(characterWorldStates).where(eq(characterWorldStates.characterId, characterId)).get()?.locationId ?? null,
        eventType: "player-" + eventType,
        title: result.title,
        description: result.description,
        clockHour: world.clockHour + hours,
        now,
      });
    }, db, now);
  } catch (error) {
    if (error instanceof EconomyReplaySignal) return getEconomySnapshot(characterId, db);
    throw error;
  }
  return getEconomySnapshot(characterId, db);
}

function getPlayerState(tx: Tx, characterId: string) {
  const state = tx.select().from(characterWorldStates).where(eq(characterWorldStates.characterId, characterId)).get();
  if (!state) throw new EconomyError("Player world state could not be loaded.", 404);
  return state;
}

export function getEconomySnapshot(characterId: string, db: GameDatabase = getDatabase()): EconomySnapshot {
  const world = getPlayerWorldSnapshot(characterId, db);
  const inventory = world.inventory.items.map((item) => ({
    itemId: item.itemId, name: item.item.name, quantity: item.quantity, equippedSlot: item.equippedSlot,
    ...(EQUIPMENT_CATALOG[item.itemId].useEffect ? { useEffect: EQUIPMENT_CATALOG[item.itemId].useEffect } : {}),
  }));
  const inventoryById = new Map(inventory.map((item) => [item.itemId, item.quantity]));
  const marketRows = db.select().from(worldMarkets).where(eq(worldMarkets.locationId, world.player.locationId)).all();
  const markets = marketRows.flatMap((row) => {
    const parsed = EquipmentItemIdSchema.safeParse(row.itemId);
    if (!parsed.success) return [];
    return [{
      itemId: parsed.data, name: EQUIPMENT_CATALOG[parsed.data].name, stackable: EQUIPMENT_CATALOG[parsed.data].stackable, stock: row.stock,
      unitPrice: row.currentPrice, sellPrice: Math.max(1, Math.min(Math.floor(row.currentPrice / 4), Math.floor(row.basePrice / 4))),
    }];
  });
  const recipes = CRAFTING_RECIPES.map((recipe) => {
    const ingredients = recipe.ingredients.map((ingredient) => ({
      ...ingredient, name: EQUIPMENT_CATALOG[ingredient.itemId].name,
    }));
    const missingIngredients = ingredients.filter((ingredient) => (inventoryById.get(ingredient.itemId) ?? 0) < ingredient.quantity)
      .map((ingredient) => ingredient.name + " " + ingredient.quantity);
    return {
      id: recipe.id, version: recipe.version, name: recipe.name, description: recipe.description,
      station: recipe.station, available: world.player.locationId === recipe.locationId && missingIngredients.length === 0,
      missingIngredients, ingredients,
      output: { ...recipe.output, name: EQUIPMENT_CATALOG[recipe.output.itemId].name },
    };
  });
  const recentTransactions = db.select().from(characterEconomyEvents)
    .where(eq(characterEconomyEvents.characterId, characterId))
    .orderBy(desc(characterEconomyEvents.createdAt)).limit(10).all()
    .map((event) => ({
      id: event.id, eventType: event.eventType, createdAt: new Date(event.createdAt).toISOString(),
      payload: JSON.parse(event.payload) as unknown,
    }));
  return {
    player: {
      characterId, locationId: world.player.locationId, locationName: world.player.locationName,
      currency: world.player.currency,
    },
    markets, inventory, recipes, recentTransactions,
  };
}

export function buyMarketItem(
  input: z.input<typeof ItemActionSchema>,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): EconomySnapshot {
  const parsed = ItemActionSchema.parse(input);
  const request = { itemId: parsed.itemId, quantity: parsed.quantity };
  return executeEconomyAction(parsed.characterId, parsed.actionId, "buy", request, (tx, world) => {
    const player = getPlayerState(tx, parsed.characterId);
    const market = tx.select().from(worldMarkets).where(and(
      eq(worldMarkets.worldId, world.id), eq(worldMarkets.locationId, player.locationId),
      eq(worldMarkets.itemId, parsed.itemId),
    )).get();
    if (!market) throw new EconomyError("This item is not sold at the current market.", 404);
    if (market.stock < parsed.quantity) throw new EconomyError("The market does not have enough stock.", 409);
    const definition = EQUIPMENT_CATALOG[parsed.itemId];
    if (!definition.stackable && parsed.quantity !== 1) throw new EconomyError("Non-stackable equipment can only be purchased one at a time.");
    let total = 0;
    let nextSupply = market.supply;
    let nextDemand = market.demand;
    let nextPrice = market.currentPrice;
    for (let unit = 0; unit < parsed.quantity; unit += 1) {
      total += nextPrice;
      nextSupply = Math.max(1, nextSupply - 1);
      nextDemand = Math.min(1000, nextDemand + 1);
      nextPrice = calculateMarketPrice(market.basePrice, nextSupply, nextDemand);
    }
    if (!Number.isSafeInteger(total) || total > player.currency) throw new EconomyError("You do not have enough copper.", 409);
    addInventoryTx(tx, parsed.characterId, parsed.itemId, parsed.quantity, now);
    tx.update(worldMarkets).set({
      stock: market.stock - parsed.quantity, supply: nextSupply,
      demand: nextDemand, currentPrice: nextPrice, updatedAt: now,
    }).where(eq(worldMarkets.id, market.id)).run();
    tx.update(characterWorldStates).set({ currency: player.currency - total, updatedAt: now })
      .where(eq(characterWorldStates.characterId, parsed.characterId)).run();
    return {
      title: "Market purchase",
      description: parsed.quantity + " " + definition.name + " purchased for " + total + " copper.",
      result: { itemId: parsed.itemId, quantity: parsed.quantity, unitPrice: Math.floor(total / parsed.quantity), total },
    };
  }, db, now);
}

export function sellMarketItem(
  input: z.input<typeof ItemActionSchema>,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): EconomySnapshot {
  const parsed = ItemActionSchema.parse(input);
  const request = { itemId: parsed.itemId, quantity: parsed.quantity };
  return executeEconomyAction(parsed.characterId, parsed.actionId, "sell", request, (tx, world) => {
    const player = getPlayerState(tx, parsed.characterId);
    const market = tx.select().from(worldMarkets).where(and(
      eq(worldMarkets.worldId, world.id), eq(worldMarkets.locationId, player.locationId),
      eq(worldMarkets.itemId, parsed.itemId),
    )).get();
    if (!market) throw new EconomyError("The current market does not trade this item.", 404);
    const definition = EQUIPMENT_CATALOG[parsed.itemId];
    if (!definition.stackable && parsed.quantity !== 1) throw new EconomyError("Non-stackable equipment can only be sold one at a time.");
    if (market.stock + parsed.quantity > 9999) throw new EconomyError("The market cannot accept more stock.", 409);
    let total = 0;
    let nextSupply = market.supply;
    let nextDemand = market.demand;
    let nextPrice = market.currentPrice;
    for (let unit = 0; unit < parsed.quantity; unit += 1) {
      total += Math.max(1, Math.min(Math.floor(nextPrice / 4), Math.floor(market.basePrice / 4)));
      nextSupply = Math.min(1000, nextSupply + 1);
      nextDemand = Math.max(1, nextDemand - 1);
      nextPrice = calculateMarketPrice(market.basePrice, nextSupply, nextDemand);
    }
    removeInventoryTx(tx, parsed.characterId, parsed.itemId, parsed.quantity, now);
    tx.update(worldMarkets).set({
      stock: market.stock + parsed.quantity, supply: nextSupply, demand: nextDemand,
      currentPrice: nextPrice, updatedAt: now,
    }).where(eq(worldMarkets.id, market.id)).run();
    tx.update(characterWorldStates).set({ currency: player.currency + total, updatedAt: now })
      .where(eq(characterWorldStates.characterId, parsed.characterId)).run();
    return {
      title: "Market sale",
      description: parsed.quantity + " " + definition.name + " sold for " + total + " copper.",
      result: { itemId: parsed.itemId, quantity: parsed.quantity, unitPrice: Math.floor(total / parsed.quantity), total },
    };
  }, db, now);
}

export function craftItem(
  input: z.input<typeof CraftActionSchema>,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): EconomySnapshot {
  const parsed = CraftActionSchema.parse(input);
  const recipe = CRAFTING_RECIPES.find((entry) => entry.id === parsed.recipeId);
  if (!recipe) throw new EconomyError("Crafting recipe was not found.", 404);
  const request = { recipeId: recipe.id, version: recipe.version };
  return executeEconomyAction(parsed.characterId, parsed.actionId, "craft", request, (tx) => {
    const player = getPlayerState(tx, parsed.characterId);
    if (player.locationId !== recipe.locationId) throw new EconomyError("Travel to Kaifeng to use this crafting station.", 409);
    for (const ingredient of recipe.ingredients) {
      if (inventoryQuantity(tx, parsed.characterId, ingredient.itemId) < ingredient.quantity) {
        throw new EconomyError("Missing ingredient: " + EQUIPMENT_CATALOG[ingredient.itemId].name + ".", 409);
      }
    }
    for (const ingredient of recipe.ingredients) removeInventoryTx(tx, parsed.characterId, ingredient.itemId, ingredient.quantity, now);
    addInventoryTx(tx, parsed.characterId, recipe.output.itemId, recipe.output.quantity, now);
    advanceQuestProgressTx(tx, parsed.characterId, { type: "craft", itemId: recipe.output.itemId, quantity: recipe.output.quantity }, now);
    return {
      title: "Crafting completed",
      description: recipe.name + " crafted at the " + recipe.station + ".",
      result: { recipeId: recipe.id, version: recipe.version, output: recipe.output },
    };
  }, db, now, recipe.durationHours);
}


export function consumeInventoryItem(
  input: z.input<typeof UseActionSchema>,
  db: GameDatabase = getDatabase(),
  now = new Date(),
  randomSource?: RandomSource,
): EconomySnapshot {
  const parsed = UseActionSchema.parse(input);
  const definition = EQUIPMENT_CATALOG[parsed.itemId];
  if (!definition.useEffect) throw new EconomyError("This item cannot be used directly.", 409);
  const request = { itemId: parsed.itemId };
  getCharacterHealth(parsed.characterId, db);

  return executeEconomyAction(parsed.characterId, parsed.actionId, "use", request, (tx) => {
    const activeEncounter = tx.select().from(characterEncounters).where(and(
      eq(characterEncounters.characterId, parsed.characterId),
      eq(characterEncounters.status, "active"),
    )).get();
    if (activeEncounter) throw new EconomyError("Consumables cannot be used during an active encounter.", 409);

    const health = tx.select().from(characterHealth).where(eq(characterHealth.characterId, parsed.characterId)).get();
    if (!health) throw new EconomyError("Character health profile was not found.", 404);
    if (health.currentHitPoints >= health.maxHitPoints) {
      throw new EconomyError("You are already at full health.", 409);
    }

    removeInventoryTx(tx, parsed.characterId, parsed.itemId, 1, now);
    const effect = definition.useEffect as ItemUseEffect;
    if (effect.kind !== "heal") throw new EconomyError("This item's use effect is not supported.", 409);
    const roll = rollDiceExpression(effect.diceExpression, {
      ...(randomSource ? { randomSource } : {}),
      context: { actorId: parsed.characterId, purpose: "consumable-healing", source: parsed.itemId },
    });
    const healing = applyRolledHealingTx(tx, parsed.characterId, roll.total, roll, parsed.itemId, now);
    return {
      title: "Consumed " + definition.name,
      description: definition.name + " restored " + healing.appliedHpChange + " HP (" + roll.total + " rolled).",
      result: { itemId: parsed.itemId, roll, appliedHpChange: healing.appliedHpChange, currentHitPoints: healing.currentHitPoints },
    };
  }, db, now);
}

export function getEconomyRecipeIds(): string[] {
  return CRAFTING_RECIPES.map((recipe) => recipe.id);
}
