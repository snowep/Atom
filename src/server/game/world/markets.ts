import { eq } from "drizzle-orm";
import { calculateMarketPrice } from "@/game/world/simulation";
import { getDatabase } from "@/server/db";
import { worldMarkets } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;
type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

const CARRIED_FOOD_ITEM_IDS = ["rations", "travel-rations", "river-fish"] as const;
const MARKET_FOOD_ITEM_IDS = ["travel-rations", "river-fish"] as const;

function getMarketFoodCost(currentPrice: number): number {
  return Math.max(1, Math.ceil(currentPrice / 4));
}

export function getNpcFoodAvailability(
  tx: GameTransaction,
  locationId: string,
  inventory: Record<string, number>,
  wealth: number,
): number {
  const carried = CARRIED_FOOD_ITEM_IDS.reduce(
    (total, itemId) => total + Math.max(0, inventory[itemId] ?? 0),
    0,
  );
  const marketFood = tx.select().from(worldMarkets)
    .where(eq(worldMarkets.locationId, locationId)).all()
    .filter((market) =>
      (MARKET_FOOD_ITEM_IDS as readonly string[]).includes(market.itemId)
      && market.stock > 0
      && wealth >= getMarketFoodCost(market.currentPrice),
    )
    .reduce((total, market) => total + market.stock, 0);
  return carried + marketFood;
}

export type NpcFoodConsumption = {
  inventory: Record<string, number>;
  wealth: number;
  itemId: string;
  source: "carried" | "market";
  cost: number;
};

/**
 * Consume carried food first. If none is carried, purchase one local ration
 * from a real market row and update stock, supply, demand, and price atomically.
 */
export function consumeNpcFood(
  tx: GameTransaction,
  locationId: string,
  inventory: Record<string, number>,
  wealth: number,
  now: Date,
): NpcFoodConsumption | null {
  const nextInventory = { ...inventory };
  const carriedItemId = CARRIED_FOOD_ITEM_IDS.find((itemId) => (nextInventory[itemId] ?? 0) > 0);
  if (carriedItemId) {
    nextInventory[carriedItemId] = Math.max(0, (nextInventory[carriedItemId] ?? 0) - 1);
    return {
      inventory: nextInventory,
      wealth,
      itemId: carriedItemId,
      source: "carried",
      cost: 0,
    };
  }

  const priority = new Map<string, number>(MARKET_FOOD_ITEM_IDS.map((itemId, index) => [itemId, index]));
  const markets = tx.select().from(worldMarkets).where(eq(worldMarkets.locationId, locationId)).all()
    .filter((market) => market.stock > 0
      && (MARKET_FOOD_ITEM_IDS as readonly string[]).includes(market.itemId))
    .sort((left, right) =>
      (priority.get(left.itemId) ?? 99) - (priority.get(right.itemId) ?? 99)
      || left.itemId.localeCompare(right.itemId),
    );

  for (const market of markets) {
    const cost = getMarketFoodCost(market.currentPrice);
    if (wealth < cost) continue;
    const supply = Math.max(1, market.supply - 1);
    const demand = Math.min(1000, market.demand + 1);
    tx.update(worldMarkets).set({
      stock: market.stock - 1,
      supply,
      demand,
      currentPrice: calculateMarketPrice(market.basePrice, supply, demand),
      updatedAt: now,
    }).where(eq(worldMarkets.id, market.id)).run();
    return {
      inventory: nextInventory,
      wealth: Math.max(0, wealth - cost),
      itemId: market.itemId,
      source: "market",
      cost,
    };
  }
  return null;
}

type WorkRecipe = {
  inputs: ReadonlyArray<{ itemId: string; quantity: number }>;
  outputs: ReadonlyArray<{ itemId: string; quantity: number }>;
};

const WORK_RECIPES: Readonly<Record<string, WorkRecipe>> = {
  herbalist: {
    inputs: [{ itemId: "wild-herb", quantity: 1 }],
    outputs: [{ itemId: "dried-herb-bundle", quantity: 1 }],
  },
  innkeeper: {
    inputs: [
      { itemId: "river-fish", quantity: 1 },
      { itemId: "river-tea", quantity: 1 },
    ],
    outputs: [{ itemId: "travel-rations", quantity: 2 }],
  },
  blacksmith: {
    inputs: [{ itemId: "iron-sand", quantity: 2 }],
    outputs: [{ itemId: "iron-ingot", quantity: 1 }],
  },
  fisher: {
    inputs: [{ itemId: "river-fish", quantity: 1 }],
    outputs: [{ itemId: "river-fish", quantity: 1 }],
  },
};

export type NpcWorkResult = {
  inventory: Record<string, number>;
  produced: string[];
  blockedReason: string | null;
};

/**
 * Convert carried raw materials into profession-specific market goods.
 * Required inputs are consumed and outputs stocked in the same world tick.
 */
export function updateMarketAfterWork(
  tx: GameTransaction,
  locationId: string,
  profession: string,
  inventory: Record<string, number>,
  now: Date,
): NpcWorkResult {
  const profile = profession.trim().toLowerCase();
  const recipe = Object.entries(WORK_RECIPES).find(([key]) => profile.includes(key))?.[1];
  if (!recipe) return { inventory: { ...inventory }, produced: [], blockedReason: null };

  const nextInventory = { ...inventory };
  const missingInput = recipe.inputs.find((input) => (nextInventory[input.itemId] ?? 0) < input.quantity);
  if (missingInput) {
    return {
      inventory: nextInventory,
      produced: [],
      blockedReason: "lacked " + missingInput.quantity + " " + missingInput.itemId.replace(/-/g, " ") + " for production",
    };
  }

  const markets = tx.select().from(worldMarkets).where(eq(worldMarkets.locationId, locationId)).all();
  const outputRows = recipe.outputs.map((output) => ({
    output,
    market: markets.find((entry) => entry.itemId === output.itemId),
  }));
  const unavailable = outputRows.find(({ output, market }) =>
    !market || market.stock + output.quantity > 9999,
  );
  if (unavailable) {
    return {
      inventory: nextInventory,
      produced: [],
      blockedReason: "could not find market capacity for " + unavailable.output.itemId.replace(/-/g, " "),
    };
  }

  for (const input of recipe.inputs) {
    const remaining = (nextInventory[input.itemId] ?? 0) - input.quantity;
    if (remaining > 0) nextInventory[input.itemId] = remaining;
    else delete nextInventory[input.itemId];
  }

  const produced: string[] = [];
  for (const { output, market } of outputRows) {
    if (!market) continue;
    const stock = market.stock + output.quantity;
    const supply = Math.min(1000, market.supply + output.quantity);
    tx.update(worldMarkets).set({
      stock,
      supply,
      currentPrice: calculateMarketPrice(market.basePrice, supply, market.demand),
      updatedAt: now,
    }).where(eq(worldMarkets.id, market.id)).run();
    produced.push(output.quantity + " " + output.itemId.replace(/-/g, " "));
  }

  return { inventory: nextInventory, produced, blockedReason: null };
}
