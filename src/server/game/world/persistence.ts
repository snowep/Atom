import { eq } from "drizzle-orm";
import { calculateMarketPrice } from "@/game/world/simulation";
import {
  MAX_OFFLINE_SIMULATION_HOURS, WORLD_ID, WORLD_SIMULATION_VERSION,
  WorldRecordStateSchema,
} from "@/game/world/types";
import { getDatabase } from "@/server/db";
import {
  worldFactions, worldLocations, worldMarkets, worldNpcs, worldResources, worlds,
} from "@/server/db/schema";
import { FACTION_SEEDS, LOCATION_SEEDS, NPC_SEEDS } from "./seed";

type GameDatabase = ReturnType<typeof getDatabase>;
const WORLD_SEED = "atom-kaifeng-world-seed-v1";

const SUPPLEMENTAL_FOOD_MARKETS = [
  { id: "market-grove-rations", locationId: "loc-bamboo-grove", itemId: "travel-rations", stock: 8, basePrice: 2, supply: 8, demand: 6 },
  { id: "market-river-rations", locationId: "loc-jade-river", itemId: "travel-rations", stock: 7, basePrice: 2, supply: 7, demand: 5 },
  { id: "market-peak-rations", locationId: "loc-azure-peak", itemId: "travel-rations", stock: 5, basePrice: 3, supply: 5, demand: 8 },
] as const;

function ensureSupplementalFoodMarkets(db: GameDatabase, now: Date): void {
  db.transaction((tx) => {
    for (const market of SUPPLEMENTAL_FOOD_MARKETS) {
      const existing = tx.select().from(worldMarkets).where(eq(worldMarkets.id, market.id)).get();
      if (existing) continue;
      tx.insert(worldMarkets).values({
        ...market,
        worldId: WORLD_ID,
        currentPrice: calculateMarketPrice(market.basePrice, market.supply, market.demand),
        updatedAt: now,
      }).run();
    }
  });
}

function parseJson<T>(value: string, parser: { parse: (input: unknown) => T }): T {
  let parsed: unknown;
  try { parsed = JSON.parse(value) as unknown; }
  catch { throw new Error("Stored world data is not valid JSON."); }
  return parser.parse(parsed);
}

export function ensureWorld(
  db: GameDatabase = getDatabase(),
  now = new Date(),
): void {
  const existing = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (existing) {
    parseJson(existing.payload, WorldRecordStateSchema);
    // Backfill new deterministic market seeds into existing local saves.
    ensureSupplementalFoodMarkets(db, now);
    return;
  }

  const recordState = WorldRecordStateSchema.parse({
    schemaVersion: 1,
    simulationVersion: WORLD_SIMULATION_VERSION,
    offlineProgressionCapHours: MAX_OFFLINE_SIMULATION_HOURS,
  });
  db.transaction((tx) => {
    const current = tx.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
    if (current) return;
    tx.insert(worlds).values({
      id: WORLD_ID,
      name: "The Central Plains",
      seed: WORLD_SEED,
      clockHour: 6,
      lastSimulatedAt: now,
      payload: JSON.stringify(recordState),
      createdAt: now,
      updatedAt: now,
    }).run();

    for (const location of LOCATION_SEEDS) {
      tx.insert(worldLocations).values({
        id: location.id,
        worldId: WORLD_ID,
        name: location.name,
        category: location.category,
        region: location.region,
        description: location.description,
        payload: JSON.stringify(location.state),
        createdAt: now,
        updatedAt: now,
      }).run();
    }

    for (const faction of FACTION_SEEDS) {
      tx.insert(worldFactions).values({
        id: faction.id,
        worldId: WORLD_ID,
        name: faction.name,
        type: faction.type,
        headquartersLocationId: faction.headquartersLocationId,
        payload: JSON.stringify(faction.state),
        createdAt: now,
        updatedAt: now,
      }).run();
    }

    for (const npc of NPC_SEEDS) {
      tx.insert(worldNpcs).values({
        id: npc.id,
        worldId: WORLD_ID,
        name: npc.name,
        profession: npc.profession,
        locationId: npc.locationId,
        activity: npc.activity,
        nextActionAt: 7,
        payload: JSON.stringify(npc.state),
        createdAt: now,
        updatedAt: now,
      }).run();
    }

    const resources = [
      { id: "resource-grove-wild-herb", locationId: "loc-bamboo-grove", resourceId: "wild-herb", quantity: 18, capacity: 30, regeneration: 1 },
      { id: "resource-grove-spirit-bamboo", locationId: "loc-bamboo-grove", resourceId: "spirit-bamboo", quantity: 9, capacity: 16, regeneration: 1 },
      { id: "resource-river-iron-sand", locationId: "loc-jade-river", resourceId: "iron-sand", quantity: 12, capacity: 24, regeneration: 1 },
      { id: "resource-peak-mountain-ginseng", locationId: "loc-azure-peak", resourceId: "mountain-ginseng", quantity: 6, capacity: 10, regeneration: 1 },
    ];
    for (const resource of resources) {
      tx.insert(worldResources).values({
        id: resource.id,
        worldId: WORLD_ID,
        locationId: resource.locationId,
        resourceId: resource.resourceId,
        quantity: resource.quantity,
        capacity: resource.capacity,
        regenerationPerCycle: resource.regeneration,
        updatedAt: now,
      }).run();
    }

    const markets = [
      { id: "market-kaifeng-herbs", locationId: "loc-kaifeng", itemId: "dried-herb-bundle", stock: 14, basePrice: 8, supply: 14, demand: 18 },
      { id: "market-kaifeng-tea", locationId: "loc-kaifeng", itemId: "river-tea", stock: 28, basePrice: 3, supply: 28, demand: 22 },
      { id: "market-kaifeng-iron", locationId: "loc-kaifeng", itemId: "iron-ingot", stock: 9, basePrice: 16, supply: 9, demand: 13 },
      { id: "market-kaifeng-straight-sword", locationId: "loc-kaifeng", itemId: "straight-sword", stock: 3, basePrice: 35, supply: 3, demand: 3 },
      { id: "market-kaifeng-spear", locationId: "loc-kaifeng", itemId: "spear", stock: 3, basePrice: 30, supply: 3, demand: 3 },
      { id: "market-kaifeng-staff", locationId: "loc-kaifeng", itemId: "wooden-staff", stock: 5, basePrice: 8, supply: 5, demand: 5 },
      { id: "market-kaifeng-shortbow", locationId: "loc-kaifeng", itemId: "shortbow", stock: 2, basePrice: 25, supply: 2, demand: 2 },
      { id: "market-kaifeng-leather-armor", locationId: "loc-kaifeng", itemId: "leather-armor", stock: 2, basePrice: 22, supply: 2, demand: 2 },
      { id: "market-kaifeng-shield", locationId: "loc-kaifeng", itemId: "shield", stock: 3, basePrice: 15, supply: 3, demand: 3 },
      { id: "market-kaifeng-rations", locationId: "loc-kaifeng", itemId: "travel-rations", stock: 20, basePrice: 2, supply: 20, demand: 20 },
      { id: "market-river-fish", locationId: "loc-jade-river", itemId: "river-fish", stock: 20, basePrice: 4, supply: 20, demand: 17 },
    ];
    for (const market of markets) {
      tx.insert(worldMarkets).values({
        ...market,
        worldId: WORLD_ID,
        currentPrice: calculateMarketPrice(market.basePrice, market.supply, market.demand),
        updatedAt: now,
      }).run();
    }
  });
  // Keep initial-world creation and upgrades on the same market seed path.
  ensureSupplementalFoodMarkets(db, now);
}

/**
 * Record a world event and give knowledge only to actors and NPCs physically
 * present at its location. This is also the extension point for later M3
 * player-created events; the engine never broadcasts events to every NPC.
 */
