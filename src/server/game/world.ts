import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import {
  MAX_MANUAL_ADVANCE_HOURS,
  MAX_OFFLINE_SIMULATION_HOURS,
  WORLD_ID,
  WORLD_SIMULATION_VERSION,
  WorldFactionStateSchema,
  WorldLocationStateSchema,
  WorldNpcStateSchema,
  WorldRecordStateSchema,
  type WorldFactionState,
  type WorldLocationState,
  type WorldNpcState,
  type WorldSnapshot,
} from "@/game/world/types";
import {
  calculateMarketPrice,
  clampNeed,
  deterministicInt,
  getOfflineAdvanceHours,
  getWorldClockLabel,
  selectScheduledAction,
} from "@/game/world/simulation";
import { getDatabase } from "@/server/db";
import {
  worldEvents,
  worldFactions,
  worldLocations,
  worldMarkets,
  worldMemories,
  worldNpcs,
  worldRelationships,
  worldResources,
  worlds,
} from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;
type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];
type WorldRow = typeof worlds.$inferSelect;
type NpcRow = typeof worldNpcs.$inferSelect;
type MarketRow = typeof worldMarkets.$inferSelect;

const HOUR_MS = 60 * 60 * 1000;
const WORLD_SEED = "atom-kaifeng-world-seed-v1";

const LOCATION_SEEDS: Array<{
  id: string;
  name: string;
  category: string;
  region: string;
  description: string;
  state: WorldLocationState;
}> = [
  {
    id: "loc-kaifeng",
    name: "Kaifeng",
    category: "settlement",
    region: "Central Plains",
    description: "A walled river city where merchants, travelers, guards and martial cultivators cross paths.",
    state: {
      schemaVersion: 1,
      connections: ["loc-bamboo-grove", "loc-jade-river"],
      environment: { season: "Spring", weather: "Clear", temperatureC: 19, hazardLevel: 1 },
    },
  },
  {
    id: "loc-bamboo-grove",
    name: "Whispering Bamboo Grove",
    category: "wilderness",
    region: "Eastern Hills",
    description: "A quiet belt of bamboo and medicinal plants. Footpaths connect the grove to Kaifeng and Azure Peak.",
    state: {
      schemaVersion: 1,
      connections: ["loc-kaifeng", "loc-azure-peak"],
      environment: { season: "Spring", weather: "Misty", temperatureC: 16, hazardLevel: 3 },
    },
  },
  {
    id: "loc-jade-river",
    name: "Jade River Crossing",
    category: "river crossing",
    region: "Central Plains",
    description: "A busy ferry crossing watched by the city guard and supplied by river traders.",
    state: {
      schemaVersion: 1,
      connections: ["loc-kaifeng"],
      environment: { season: "Spring", weather: "Breezy", temperatureC: 18, hazardLevel: 2 },
    },
  },
  {
    id: "loc-azure-peak",
    name: "Azure Peak",
    category: "mountain sect",
    region: "Eastern Hills",
    description: "A steep mountain sanctuary used by the Iron Crane Sect for martial training and meditation.",
    state: {
      schemaVersion: 1,
      connections: ["loc-bamboo-grove"],
      environment: { season: "Spring", weather: "Clouded", temperatureC: 11, hazardLevel: 5 },
    },
  },
];

const FACTION_SEEDS: Array<{
  id: string;
  name: string;
  type: string;
  headquartersLocationId: string;
  state: WorldFactionState;
}> = [
  {
    id: "faction-iron-crane",
    name: "Iron Crane Sect",
    type: "martial sect",
    headquartersLocationId: "loc-azure-peak",
    state: {
      schemaVersion: 1,
      doctrine: "Discipline, restraint and protection of the mountain passes.",
      influence: 42,
      treasury: 180,
      goals: ["Maintain the mountain paths", "Train the next generation"],
    },
  },
  {
    id: "faction-jade-ledger",
    name: "Jade Ledger Guild",
    type: "merchant guild",
    headquartersLocationId: "loc-kaifeng",
    state: {
      schemaVersion: 1,
      doctrine: "Reliable trade, clear accounts and guarded caravan routes.",
      influence: 36,
      treasury: 420,
      goals: ["Keep Kaifeng supplied", "Secure the river crossing"],
    },
  },
  {
    id: "faction-kaifeng-watch",
    name: "Kaifeng Watch",
    type: "city authority",
    headquartersLocationId: "loc-kaifeng",
    state: {
      schemaVersion: 1,
      doctrine: "Keep public order and protect travelers within the city district.",
      influence: 30,
      treasury: 95,
      goals: ["Keep the roads safe", "Maintain the river patrol"],
    },
  },
];

type NpcSeed = {
  id: string;
  name: string;
  profession: string;
  locationId: string;
  activity: string;
  state: WorldNpcState;
};

const NPC_SEEDS: NpcSeed[] = [
  {
    id: "npc-li-xue",
    name: "Li Xue",
    profession: "Herbalist",
    locationId: "loc-kaifeng",
    activity: "Preparing medicinal stock",
    state: {
      schemaVersion: 1,
      personality: { courage: 42, diligence: 82, sociability: 64, ambition: 58 },
      needs: { fatigue: 12, hunger: 18, qi: 72, wealth: 44 },
      goal: { kind: "gather", description: "Restock rare medicinal herbs", targetLocationId: "loc-bamboo-grove", progress: 0 },
      schedule: [
        { hour: 8, action: "work" }, { hour: 12, action: "socialize" },
        { hour: 15, action: "travel", locationId: "loc-bamboo-grove" },
        { hour: 16, action: "gather" },
        { hour: 19, action: "travel", locationId: "loc-kaifeng" },
        { hour: 22, action: "rest" },
      ],
      inventory: { "dried-herb": 4 },
      skills: { profession: 34, martial: 8 },
      factionId: "faction-jade-ledger",
    },
  },
  {
    id: "npc-chen-wei",
    name: "Chen Wei",
    profession: "City guard",
    locationId: "loc-kaifeng",
    activity: "Watching the south gate",
    state: {
      schemaVersion: 1,
      personality: { courage: 78, diligence: 76, sociability: 38, ambition: 32 },
      needs: { fatigue: 16, hunger: 24, qi: 55, wealth: 35 },
      goal: { kind: "travel", description: "Patrol the Jade River crossing", targetLocationId: "loc-jade-river", progress: 0 },
      schedule: [
        { hour: 7, action: "travel", locationId: "loc-jade-river" },
        { hour: 9, action: "work" },
        { hour: 11, action: "travel", locationId: "loc-kaifeng" },
        { hour: 18, action: "work" }, { hour: 22, action: "rest" },
      ],
      inventory: { "rations": 2 },
      skills: { profession: 28, martial: 26 },
      factionId: "faction-kaifeng-watch",
    },
  },
  {
    id: "npc-shen-rui",
    name: "Shen Rui",
    profession: "Iron Crane disciple",
    locationId: "loc-azure-peak",
    activity: "Meditating above the training yard",
    state: {
      schemaVersion: 1,
      personality: { courage: 66, diligence: 91, sociability: 34, ambition: 83 },
      needs: { fatigue: 10, hunger: 20, qi: 88, wealth: 16 },
      goal: { kind: "train", description: "Improve foundational sword practice", targetLocationId: "loc-azure-peak", progress: 0 },
      schedule: [
        { hour: 6, action: "train" },
        { hour: 13, action: "travel", locationId: "loc-bamboo-grove" },
        { hour: 17, action: "travel", locationId: "loc-azure-peak" },
        { hour: 18, action: "train" }, { hour: 22, action: "rest" },
      ],
      inventory: { "training-salve": 1 },
      skills: { profession: 10, martial: 42 },
      factionId: "faction-iron-crane",
    },
  },
  {
    id: "npc-old-du",
    name: "Old Du",
    profession: "Innkeeper",
    locationId: "loc-kaifeng",
    activity: "Opening the riverside inn",
    state: {
      schemaVersion: 1,
      personality: { courage: 24, diligence: 72, sociability: 91, ambition: 28 },
      needs: { fatigue: 8, hunger: 14, qi: 36, wealth: 62 },
      goal: { kind: "work", description: "Keep the inn supplied and profitable", targetLocationId: "loc-kaifeng", progress: 0 },
      schedule: [
        { hour: 8, action: "work" }, { hour: 12, action: "socialize" },
        { hour: 18, action: "work" }, { hour: 20, action: "socialize" },
        { hour: 23, action: "rest" },
      ],
      inventory: { "tea-leaf": 12, "rations": 8 },
      skills: { profession: 48, martial: 2 },
      factionId: "faction-jade-ledger",
    },
  },
];

function parseJson<T>(value: string, parser: { parse: (input: unknown) => T }): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value) as unknown;
  } catch {
    throw new Error("Stored world data is not valid JSON.");
  }
  return parser.parse(parsed);
}

function loadWorldRow(tx: GameTransaction, worldId: string): WorldRow {
  const row = tx.select().from(worlds).where(eq(worlds.id, worldId)).get();
  if (!row) throw new Error("The requested world does not exist.");
  parseJson(row.payload, WorldRecordStateSchema);
  return row;
}

export function ensureWorld(
  db: GameDatabase = getDatabase(),
  now = new Date(),
): void {
  const existing = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (existing) {
    parseJson(existing.payload, WorldRecordStateSchema);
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
}

type WorldEventInput = {
  worldId: string;
  locationId: string | null;
  eventType: string;
  title: string;
  description: string;
  clockHour: number;
  actorNpcIds?: string[];
  now?: Date;
};

function recordWorldEventTx(tx: GameTransaction, input: WorldEventInput): string {
  const now = input.now ?? new Date();
  const eventId = randomUUID();
  tx.insert(worldEvents).values({
    id: eventId,
    worldId: input.worldId,
    locationId: input.locationId,
    eventType: input.eventType,
    title: input.title,
    description: input.description,
    clockHour: input.clockHour,
    payload: JSON.stringify({ actorNpcIds: input.actorNpcIds ?? [] }),
    createdAt: now,
  }).run();

  const observers = input.locationId
    ? tx.select().from(worldNpcs).where(and(
      eq(worldNpcs.worldId, input.worldId),
      eq(worldNpcs.locationId, input.locationId),
    )).all()
    : [];
  const observerIds = new Set([
    ...observers.map((npc) => npc.id),
    ...(input.actorNpcIds ?? []),
  ]);
  for (const npcId of observerIds) {
    tx.insert(worldMemories).values({
      id: randomUUID(),
      worldId: input.worldId,
      npcId,
      eventId,
      knowledgeKind: (input.actorNpcIds ?? []).includes(npcId) ? "witnessed" : "witnessed",
      sourceNpcId: null,
      clockHour: input.clockHour,
      payload: JSON.stringify({
        summary: input.title + ": " + input.description,
        source: "direct-observation",
        locationId: input.locationId,
      }),
      createdAt: now,
    }).run();
  }
  return eventId;
}

/**
 * Record a world event and give knowledge only to actors and NPCs physically
 * present at its location. This is also the extension point for later M3
 * player-created events; the engine never broadcasts events to every NPC.
 */
export function recordObservedWorldEvent(
  input: WorldEventInput,
  db: GameDatabase = getDatabase(),
): string {
  ensureWorld(db);
  return db.transaction((tx) => recordWorldEventTx(tx, input));
}

function updateRelationship(
  tx: GameTransaction,
  worldId: string,
  fromNpcId: string,
  toNpcId: string,
  clockHour: number,
  seed: string,
): void {
  if (fromNpcId === toNpcId) return;
  const existing = tx.select().from(worldRelationships).where(and(
    eq(worldRelationships.fromNpcId, fromNpcId),
    eq(worldRelationships.toNpcId, toNpcId),
  )).get();
  const affinityDelta = deterministicInt(seed, clockHour + ":" + fromNpcId + ":" + toNpcId, 1, 2);
  const trustDelta = deterministicInt(seed, clockHour + ":trust:" + fromNpcId + ":" + toNpcId, 0, 1);
  const now = new Date();
  if (existing) {
    tx.update(worldRelationships).set({
      affinity: Math.max(-100, Math.min(100, existing.affinity + affinityDelta)),
      trust: Math.max(-100, Math.min(100, existing.trust + trustDelta)),
      updatedAt: now,
    }).where(eq(worldRelationships.id, existing.id)).run();
    return;
  }
  tx.insert(worldRelationships).values({
    id: randomUUID(),
    worldId,
    fromNpcId,
    toNpcId,
    affinity: affinityDelta,
    trust: trustDelta,
    payload: JSON.stringify({ basis: "shared-social-activity", createdAtClockHour: clockHour }),
    updatedAt: now,
  }).run();
}

function getMarketForLocation(tx: GameTransaction, locationId: string): MarketRow | undefined {
  return tx.select().from(worldMarkets).where(eq(worldMarkets.locationId, locationId)).get();
}

function updateMarketAfterWork(tx: GameTransaction, locationId: string, now: Date): void {
  const market = getMarketForLocation(tx, locationId);
  if (!market) return;
  const stock = Math.min(9999, market.stock + 1);
  const supply = Math.min(1000, market.supply + 1);
  tx.update(worldMarkets).set({
    stock,
    supply,
    currentPrice: calculateMarketPrice(market.basePrice, supply, market.demand),
    updatedAt: now,
  }).where(eq(worldMarkets.id, market.id)).run();
}

function addResourceToNpc(
  tx: GameTransaction,
  npcRow: NpcRow,
  state: WorldNpcState,
  clockHour: number,
  seed: string,
  now: Date,
): { state: WorldNpcState; description: string } {
  const available = tx.select().from(worldResources).where(and(
    eq(worldResources.worldId, npcRow.worldId),
    eq(worldResources.locationId, npcRow.locationId),
  )).all().filter((resource) => resource.quantity > 0)
    .sort((left, right) => left.resourceId.localeCompare(right.resourceId));
  const selected = available.length > 0
    ? available[deterministicInt(seed, clockHour + ":" + npcRow.id + ":resource", 0, available.length - 1)]
    : null;

  if (!selected) {
    state.needs.fatigue = clampNeed(state.needs.fatigue + 3);
    return { state, description: "searched the area, but no usable resource was available" };
  }

  tx.update(worldResources).set({
    quantity: Math.max(0, selected.quantity - 1),
    updatedAt: now,
  }).where(eq(worldResources.id, selected.id)).run();
  state.inventory[selected.resourceId] = (state.inventory[selected.resourceId] ?? 0) + 1;
  state.goal.progress += 1;
  state.needs.fatigue = clampNeed(state.needs.fatigue + 9);
  state.needs.hunger = clampNeed(state.needs.hunger + 4);
  return { state, description: "gathered one " + selected.resourceId.replace(/-/g, " ") };
}

function spreadLocalRumors(
  tx: GameTransaction,
  worldId: string,
  clockHour: number,
  now: Date,
): void {
  const recentWitnessed = tx.select().from(worldMemories).where(and(
    eq(worldMemories.worldId, worldId),
    eq(worldMemories.knowledgeKind, "witnessed"),
  )).orderBy(desc(worldMemories.clockHour)).limit(60).all();
  const npcs = tx.select().from(worldNpcs).where(eq(worldNpcs.worldId, worldId)).all();
  const npcById = new Map(npcs.map((npc) => [npc.id, npc]));

  for (const memory of recentWitnessed) {
    if (clockHour - memory.clockHour > 12) continue;
    const source = npcById.get(memory.npcId);
    if (!source) continue;
    const sourceState = parseJson(source.payload, WorldNpcStateSchema);
    for (const listener of npcs) {
      if (listener.id === source.id || listener.locationId !== source.locationId) continue;
      const listenerState = parseJson(listener.payload, WorldNpcStateSchema);
      if (listenerState.personality.sociability < 45) continue;
      const alreadyKnows = tx.select().from(worldMemories).where(and(
        eq(worldMemories.npcId, listener.id),
        eq(worldMemories.eventId, memory.eventId),
      )).get();
      if (alreadyKnows) continue;
      tx.insert(worldMemories).values({
        id: randomUUID(),
        worldId,
        npcId: listener.id,
        eventId: memory.eventId,
        knowledgeKind: "rumor",
        sourceNpcId: source.id,
        clockHour,
        payload: JSON.stringify({
          summary: "Heard from " + source.name + ": " + (JSON.parse(memory.payload) as { summary?: string }).summary,
          source: "local-conversation",
          originalClockHour: memory.clockHour,
        }),
        createdAt: now,
      }).run();
      break;
    }
  }
}

function runNpcAction(
  tx: GameTransaction,
  worldId: string,
  seed: string,
  clockHour: number,
  npcRow: NpcRow,
  now: Date,
): void {
  const state = parseJson(npcRow.payload, WorldNpcStateSchema);
  state.needs.hunger = clampNeed(state.needs.hunger + 1);
  state.needs.fatigue = clampNeed(state.needs.fatigue + 1);
  state.needs.qi = clampNeed(state.needs.qi + 1);

  const action = selectScheduledAction(state, clockHour);
  const scheduleEntry = state.schedule.find((entry) => entry.hour === clockHour % 24);
  let locationId = npcRow.locationId;
  let activity = "Moving through daily life";
  let eventType = "npc-activity";
  let title = npcRow.name + " acts";
  let description = "";

  switch (action) {
    case "rest":
      state.needs.fatigue = clampNeed(state.needs.fatigue - 28);
      state.needs.qi = clampNeed(state.needs.qi + 12);
      activity = "Resting and recovering";
      title = npcRow.name + " rests";
      description = "recovered from fatigue and replenished internal energy";
      break;
    case "work":
      state.needs.fatigue = clampNeed(state.needs.fatigue + 5);
      state.needs.hunger = clampNeed(state.needs.hunger + 4);
      state.needs.wealth = clampNeed(state.needs.wealth + 1);
      state.skills.profession = Math.min(100, state.skills.profession + 1);
      updateMarketAfterWork(tx, locationId, now);
      activity = "Working as " + npcRow.profession.toLowerCase();
      title = npcRow.name + " works";
      description = "completed a shift and contributed goods to the local market";
      break;
    case "gather": {
      const gathered = addResourceToNpc(tx, npcRow, state, clockHour, seed, now);
      activity = "Gathering resources";
      title = npcRow.name + " gathers";
      description = gathered.description;
      eventType = "resource-gathered";
      break;
    }
    case "train":
      state.needs.fatigue = clampNeed(state.needs.fatigue + 11);
      state.needs.qi = clampNeed(state.needs.qi - 8);
      state.skills.martial = Math.min(100, state.skills.martial + 1);
      state.goal.progress += 1;
      activity = "Practising martial fundamentals";
      title = npcRow.name + " trains";
      description = "completed a focused training session and improved martial discipline";
      eventType = "npc-training";
      break;
    case "travel": {
      const location = tx.select().from(worldLocations)
        .where(eq(worldLocations.id, locationId)).get();
      if (location) {
        const locationState = parseJson(location.payload, WorldLocationStateSchema);
        const requested = scheduleEntry?.locationId ?? state.goal.targetLocationId;
        const destination = requested && locationState.connections.includes(requested)
          ? requested
          : locationState.connections.length > 0
            ? locationState.connections[deterministicInt(seed, clockHour + ":" + npcRow.id + ":route", 0, locationState.connections.length - 1)]
            : null;
        if (destination) {
          locationId = destination;
          state.needs.fatigue = clampNeed(state.needs.fatigue + 7);
          activity = "Travelling between locations";
          title = npcRow.name + " travels";
          const destinationName = tx.select().from(worldLocations)
            .where(eq(worldLocations.id, destination)).get()?.name ?? "another location";
          description = "travelled from " + location.name + " to " + destinationName;
          eventType = "npc-travel";
        } else {
          activity = "Waiting for a safe route";
          title = npcRow.name + " waits";
          description = "could not find a connected destination and stayed in place";
        }
      }
      break;
    }
    case "socialize": {
      const nearby = tx.select().from(worldNpcs).where(and(
        eq(worldNpcs.worldId, worldId),
        eq(worldNpcs.locationId, locationId),
      )).all().filter((other) => other.id !== npcRow.id);
      for (const other of nearby) {
        updateRelationship(tx, worldId, npcRow.id, other.id, clockHour, seed);
      }
      state.needs.fatigue = clampNeed(state.needs.fatigue + 2);
      activity = nearby.length > 0 ? "Talking with other locals" : "Taking a quiet pause";
      title = npcRow.name + (nearby.length > 0 ? " meets other locals" : " spends time alone");
      description = nearby.length > 0
        ? "shared time with " + nearby.map((other) => other.name).join(", ") + "; familiarity and trust may grow"
        : "waited at the usual meeting place, but nobody was nearby";
      eventType = "social-interaction";
      break;
    }
  }

  tx.update(worldNpcs).set({
    locationId,
    activity,
    nextActionAt: clockHour + 1,
    payload: JSON.stringify(state),
    updatedAt: now,
  }).where(eq(worldNpcs.id, npcRow.id)).run();

  recordWorldEventTx(tx, {
    worldId,
    locationId,
    eventType,
    title,
    description,
    clockHour,
    actorNpcIds: [npcRow.id],
    now,
  });
}

function updateEnvironmentAndFactions(
  tx: GameTransaction,
  worldId: string,
  seed: string,
  clockHour: number,
  now: Date,
): void {
  const weatherOptions = ["Clear", "Misty", "Breezy", "Light rain", "Clouded"];
  for (const location of tx.select().from(worldLocations).where(eq(worldLocations.worldId, worldId)).all()) {
    const state = parseJson(location.payload, WorldLocationStateSchema);
    state.environment.weather = weatherOptions[deterministicInt(
      seed,
      clockHour + ":" + location.id + ":weather",
      0,
      weatherOptions.length - 1,
    )] ?? "Clear";
    state.environment.temperatureC = Math.max(2, Math.min(34,
      state.environment.temperatureC + deterministicInt(seed, clockHour + ":" + location.id + ":temperature", -2, 2),
    ));
    tx.update(worldLocations).set({
      payload: JSON.stringify(state),
      updatedAt: now,
    }).where(eq(worldLocations.id, location.id)).run();
  }

  for (const faction of tx.select().from(worldFactions).where(eq(worldFactions.worldId, worldId)).all()) {
    const state = parseJson(faction.payload, WorldFactionStateSchema);
    const members = tx.select().from(worldNpcs).where(eq(worldNpcs.worldId, worldId)).all()
      .filter((npc) => parseJson(npc.payload, WorldNpcStateSchema).factionId === faction.id).length;
    state.influence = Math.min(1000, state.influence + (members > 0 ? 1 : 0));
    state.treasury = Math.min(1_000_000, state.treasury + members);
    tx.update(worldFactions).set({
      payload: JSON.stringify(state),
      updatedAt: now,
    }).where(eq(worldFactions.id, faction.id)).run();
  }
}

function runWorldTick(
  tx: GameTransaction,
  world: WorldRow,
  clockHour: number,
  now: Date,
): void {
  const npcRows = tx.select().from(worldNpcs).where(eq(worldNpcs.worldId, world.id))
    .orderBy(worldNpcs.id).all();
  for (const npc of npcRows) {
    runNpcAction(tx, world.id, world.seed, clockHour, npc, now);
  }

  if (clockHour % 6 === 0) {
    for (const resource of tx.select().from(worldResources)
      .where(eq(worldResources.worldId, world.id)).all()) {
      const updated = Math.min(resource.capacity, resource.quantity + resource.regenerationPerCycle);
      tx.update(worldResources).set({ quantity: updated, updatedAt: now })
        .where(eq(worldResources.id, resource.id)).run();
    }

    for (const market of tx.select().from(worldMarkets)
      .where(eq(worldMarkets.worldId, world.id)).all()) {
      const supply = Math.max(1, Math.min(1000, market.supply + deterministicInt(
        world.seed, clockHour + ":" + market.id + ":supply", -1, 1,
      )));
      const demand = Math.max(1, Math.min(1000, market.demand + deterministicInt(
        world.seed, clockHour + ":" + market.id + ":demand", -1, 1,
      )));
      tx.update(worldMarkets).set({
        supply,
        demand,
        currentPrice: calculateMarketPrice(market.basePrice, supply, demand),
        updatedAt: now,
      }).where(eq(worldMarkets.id, market.id)).run();
    }
    spreadLocalRumors(tx, world.id, clockHour, now);
  }

  if (clockHour % 24 === 0) {
    updateEnvironmentAndFactions(tx, world.id, world.seed, clockHour, now);
  }
}

function simulateHours(
  db: GameDatabase,
  worldId: string,
  hours: number,
  lastSimulatedAt: Date,
): void {
  db.transaction((tx) => {
    const world = loadWorldRow(tx, worldId);
    for (let offset = 1; offset <= hours; offset += 1) {
      runWorldTick(tx, world, world.clockHour + offset, lastSimulatedAt);
    }
    tx.update(worlds).set({
      clockHour: world.clockHour + hours,
      lastSimulatedAt,
      updatedAt: lastSimulatedAt,
    }).where(eq(worlds.id, worldId)).run();
  });
}

export function catchUpWorld(
  db: GameDatabase = getDatabase(),
  now = new Date(),
): { simulatedHours: number; skippedHours: number } {
  ensureWorld(db, now);
  const current = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (!current) throw new Error("The seeded world could not be loaded.");
  const result = getOfflineAdvanceHours(current.lastSimulatedAt, now);
  if (result.hours === 0) return result;

  const nextLastSimulatedAt = result.skippedHours > 0
    ? now
    : new Date(current.lastSimulatedAt.getTime() + result.hours * HOUR_MS);
  simulateHours(db, current.id, result.hours, nextLastSimulatedAt);
  return result;
}

export function advanceWorldHours(
  hours: number,
  db: GameDatabase = getDatabase(),
  now = new Date(),
): void {
  if (!Number.isSafeInteger(hours) || hours < 1 || hours > MAX_MANUAL_ADVANCE_HOURS) {
    throw new RangeError("Manual world advancement must be between 1 and " + MAX_MANUAL_ADVANCE_HOURS + " hours.");
  }
  ensureWorld(db, now);
  const current = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (!current) throw new Error("The world could not be loaded.");
  simulateHours(db, current.id, hours, now);
}

export function getWorldSnapshot(
  db: GameDatabase = getDatabase(),
  now = new Date(),
): WorldSnapshot {
  ensureWorld(db, now);
  catchUpWorld(db, now);

  const world = db.select().from(worlds).where(eq(worlds.id, WORLD_ID)).get();
  if (!world) throw new Error("The world could not be loaded.");
  const worldState = parseJson(world.payload, WorldRecordStateSchema);

  const locationRows = db.select().from(worldLocations)
    .where(eq(worldLocations.worldId, world.id)).orderBy(worldLocations.name).all();
  const locationStateById = new Map(locationRows.map((location) => [
    location.id,
    parseJson(location.payload, WorldLocationStateSchema),
  ]));
  const locationNameById = new Map(locationRows.map((location) => [location.id, location.name]));
  const resourcesByLocation = new Map<string, Array<{ resourceId: string; quantity: number; capacity: number }>>();
  for (const resource of db.select().from(worldResources).where(eq(worldResources.worldId, world.id)).all()) {
    const list = resourcesByLocation.get(resource.locationId) ?? [];
    list.push({ resourceId: resource.resourceId, quantity: resource.quantity, capacity: resource.capacity });
    resourcesByLocation.set(resource.locationId, list);
  }

  const memoryCounts = new Map<string, number>();
  for (const memory of db.select().from(worldMemories).where(eq(worldMemories.worldId, world.id)).all()) {
    memoryCounts.set(memory.npcId, (memoryCounts.get(memory.npcId) ?? 0) + 1);
  }

  const npcs = db.select().from(worldNpcs).where(eq(worldNpcs.worldId, world.id))
    .orderBy(worldNpcs.name).all().map((npc) => ({
      id: npc.id,
      name: npc.name,
      profession: npc.profession,
      activity: npc.activity,
      locationId: npc.locationId,
      locationName: locationNameById.get(npc.locationId) ?? "Unknown location",
      state: parseJson(npc.payload, WorldNpcStateSchema),
      memoryCount: memoryCounts.get(npc.id) ?? 0,
    }));

  const factions = db.select().from(worldFactions).where(eq(worldFactions.worldId, world.id))
    .orderBy(worldFactions.name).all().map((faction) => ({
      id: faction.id,
      name: faction.name,
      type: faction.type,
      headquartersLocationId: faction.headquartersLocationId,
      state: parseJson(faction.payload, WorldFactionStateSchema),
    }));

  const events = db.select().from(worldEvents).where(eq(worldEvents.worldId, world.id))
    .orderBy(desc(worldEvents.clockHour)).limit(20).all().map((event) => ({
      id: event.id,
      locationId: event.locationId,
      eventType: event.eventType,
      title: event.title,
      description: event.description,
      clockHour: event.clockHour,
      createdAt: event.createdAt.toISOString(),
    }));

  const relationships = db.select().from(worldRelationships)
    .where(eq(worldRelationships.worldId, world.id)).all().map((relationship) => ({
      fromNpcId: relationship.fromNpcId,
      toNpcId: relationship.toNpcId,
      affinity: relationship.affinity,
      trust: relationship.trust,
    }));

  const markets = db.select().from(worldMarkets).where(eq(worldMarkets.worldId, world.id))
    .orderBy(worldMarkets.itemId).all().map((market) => ({
      locationId: market.locationId,
      itemId: market.itemId,
      stock: market.stock,
      basePrice: market.basePrice,
      currentPrice: market.currentPrice,
      supply: market.supply,
      demand: market.demand,
    }));

  return {
    world: {
      id: world.id,
      name: world.name,
      clockHour: world.clockHour,
      clockLabel: getWorldClockLabel(world.clockHour),
      lastSimulatedAt: world.lastSimulatedAt.toISOString(),
      offlineProgressionCapHours: worldState.offlineProgressionCapHours,
      simulationVersion: worldState.simulationVersion,
    },
    locations: locationRows.map((location) => ({
      id: location.id,
      name: location.name,
      category: location.category,
      region: location.region,
      description: location.description,
      state: locationStateById.get(location.id) as WorldLocationState,
      resources: resourcesByLocation.get(location.id) ?? [],
    })),
    npcs,
    factions,
    relationships,
    events,
    markets,
  };
}
