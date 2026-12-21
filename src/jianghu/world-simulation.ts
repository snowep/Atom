export type WorldScope = "personal" | "party" | "regional" | "global";

type EventEnvelope = {
  id: string;
  sequence: number;
  tick: number;
  scope: WorldScope;
  scopeId?: string;
  actorId: string;
};

export type WorldEvent =
  | (EventEnvelope & { type: "npc.killed"; data: { npcId: string } })
  | (EventEnvelope & { type: "resource.harvested"; data: { nodeId: string; quantity: number } })
  | (EventEnvelope & { type: "location.discovered"; data: { locationId: string } })
  | (EventEnvelope & { type: "infrastructure.destroyed"; data: { structureId: string } })
  | (EventEnvelope & { type: "market.traded"; data: { marketId: string; itemId: string; direction: "purchase" | "sale"; quantity: number } })
  | (EventEnvelope & { type: "territory.captured"; data: { regionId: string; factionId: string } })
  | (EventEnvelope & { type: "path.claimed"; data: { pathKind: "class" | "profession"; pathId: string; characterId: string; rarity: "common" | "uncommon" | "rare" | "epic" | "legendary"; holderLimit?: number } })
  | (EventEnvelope & { type: "path.released"; data: { pathKind: "class" | "profession"; pathId: string; characterId: string } })
  | (EventEnvelope & { type: "player.action"; data: { journalEntryId: string; actionType: string; title: string; summary: string; placeId: string } });

export type ResourceNode = {
  speciesId: string;
  stock: number;
  capacity: number;
  regrowthIntervalTicks: number;
  lastRegrowthTick: number;
};

export type MarketItem = {
  stock: number;
  targetStock: number;
  basePrice: number;
};

export type WorldPartition = {
  npcs: Record<string, { status: "alive" | "dead"; killedBy?: string; deathEventId?: string }>;
  resources: Record<string, ResourceNode>;
  discoveries: Record<string, { discoveredBy: string; sequence: number }>;
  structures: Record<string, { status: "intact" | "destroyed"; destroyedBy?: string }>;
  markets: Record<string, MarketItem>;
  territories: Record<string, { controllerFactionId: string; sequence: number }>;
  pathHolders: Record<string, { characterId: string; rarity: "common" | "uncommon" | "rare" | "epic" | "legendary"; claimedAtTick: number }[]>;
  actions: Record<string, { actorId: string; actionType: string; title: string; summary: string; placeId: string; tick: number; sequence: number }>;
};

export type WorldState = {
  lastSequence: number;
  appliedEventIds: string[];
  partitions: Record<string, WorldPartition>;
};

export type WorldProjection = WorldPartition;

export type WorldAudience = {
  playerId: string;
  partyId?: string;
  regionId: string;
};

function emptyPartition(): WorldPartition {
  return { npcs: {}, resources: {}, discoveries: {}, structures: {}, markets: {}, territories: {}, pathHolders: {}, actions: {} };
}

export function createWorldState(seed?: {
  resources?: Record<string, ResourceNode>;
  markets?: Record<string, MarketItem>;
}): WorldState {
  const global = emptyPartition();
  global.resources = structuredClone(seed?.resources ?? {});
  global.markets = structuredClone(seed?.markets ?? {});
  return { lastSequence: 0, appliedEventIds: [], partitions: { global } };
}

function partitionKey(event: WorldEvent): string {
  if (event.scope === "global") return "global";
  if (!event.scopeId?.trim()) throw new Error(`World event ${event.id} requires a scopeId for ${event.scope} scope.`);
  return `${event.scope}:${event.scopeId}`;
}

function getPartition(state: WorldState, key: string): WorldPartition {
  return (state.partitions[key] ??= emptyPartition());
}

function inheritedValue<K extends "resources" | "markets" | "npcs">(
  state: WorldState,
  event: WorldEvent,
  collection: K,
  entityId: string,
): WorldPartition[K] extends Record<string, infer V> ? V | undefined : never {
  const key = partitionKey(event);
  const local = state.partitions[key]?.[collection] as Record<string, unknown> | undefined;
  const global = state.partitions.global?.[collection] as Record<string, unknown> | undefined;
  return (local?.[entityId] ?? global?.[entityId]) as WorldPartition[K] extends Record<string, infer V> ? V | undefined : never;
}

function validateEnvelope(event: WorldEvent): void {
  if (!event.id.trim()) throw new Error("World event id cannot be empty.");
  if (!event.actorId.trim()) throw new Error(`World event ${event.id} requires an actorId.`);
  if (!Number.isSafeInteger(event.sequence) || event.sequence < 1) throw new Error(`World event ${event.id} has an invalid sequence.`);
  if (!Number.isSafeInteger(event.tick) || event.tick < 0) throw new Error(`World event ${event.id} has an invalid world tick.`);
  partitionKey(event);
}

function advanceResource(node: ResourceNode, tick: number): ResourceNode {
  if (tick < node.lastRegrowthTick) throw new Error("Resource event tick cannot precede the node's last regrowth tick.");
  if (node.regrowthIntervalTicks <= 0) throw new Error("Resource regrowth interval must be positive.");
  const elapsedIntervals = Math.floor((tick - node.lastRegrowthTick) / node.regrowthIntervalTicks);
  const recovered = Math.min(node.capacity - node.stock, elapsedIntervals);
  return {
    ...node,
    stock: node.stock + recovered,
    lastRegrowthTick: node.lastRegrowthTick + elapsedIntervals * node.regrowthIntervalTicks,
  };
}

export function applyWorldEvent(state: WorldState, event: WorldEvent): WorldState {
  validateEnvelope(event);
  if (state.appliedEventIds.includes(event.id)) return state;
  if (event.sequence <= state.lastSequence) {
    throw new Error(`World event sequence ${event.sequence} is not newer than ${state.lastSequence}.`);
  }

  const next = structuredClone(state);
  const partition = getPartition(next, partitionKey(event));

  switch (event.type) {
    case "npc.killed": {
      const current = inheritedValue(next, event, "npcs", event.data.npcId);
      if (current?.status === "dead") throw new Error(`NPC ${event.data.npcId} is already dead in this world scope.`);
      partition.npcs[event.data.npcId] = { status: "dead", killedBy: event.actorId, deathEventId: event.id };
      break;
    }
    case "resource.harvested": {
      const node = inheritedValue(next, event, "resources", event.data.nodeId);
      if (!node) throw new Error(`Unknown resource node: ${event.data.nodeId}.`);
      if (!Number.isSafeInteger(event.data.quantity) || event.data.quantity <= 0) throw new Error("Harvest quantity must be a positive integer.");
      const grown = advanceResource(node, event.tick);
      if (event.data.quantity > grown.stock) throw new Error(`Insufficient resource stock at node ${event.data.nodeId}.`);
      partition.resources[event.data.nodeId] = { ...grown, stock: grown.stock - event.data.quantity };
      break;
    }
    case "location.discovered":
      partition.discoveries[event.data.locationId] ??= { discoveredBy: event.actorId, sequence: event.sequence };
      break;
    case "infrastructure.destroyed":
      partition.structures[event.data.structureId] = { status: "destroyed", destroyedBy: event.actorId };
      break;
    case "market.traded": {
      const key = `${event.data.marketId}:${event.data.itemId}`;
      const item = inheritedValue(next, event, "markets", key);
      if (!item) throw new Error(`Unknown market item: ${key}.`);
      if (!Number.isSafeInteger(event.data.quantity) || event.data.quantity <= 0) throw new Error("Trade quantity must be a positive integer.");
      const delta = event.data.direction === "purchase" ? -event.data.quantity : event.data.quantity;
      if (item.stock + delta < 0) throw new Error(`Insufficient market stock for ${key}.`);
      partition.markets[key] = { ...item, stock: item.stock + delta };
      break;
    }
    case "territory.captured":
      partition.territories[event.data.regionId] = { controllerFactionId: event.data.factionId, sequence: event.sequence };
      break;
    case "path.claimed": {
      if (event.scope !== "global") throw new Error("Class and profession availability must be global.");
      if (!event.data.pathId.trim() || !event.data.characterId.trim()) throw new Error("Path ID and character ID are required.");
      const key = `${event.data.pathKind}:${event.data.pathId}`;
      const holders = partition.pathHolders[key] ?? [];
      if (holders.some((holder) => holder.characterId === event.data.characterId)) throw new Error("Character already holds this class or profession.");
      const limit = event.data.rarity === "common" ? null : event.data.rarity === "legendary" ? 1 : event.data.holderLimit;
      if (limit === undefined) throw new Error("A holder limit must be authored for uncommon, rare and epic paths.");
      if (limit !== null && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error("Path holder limit must be a positive integer.");
      if (limit !== null && holders.length >= limit) throw new Error("Class or profession holder capacity has been reached.");
      partition.pathHolders[key] = [...holders, { characterId: event.data.characterId, rarity: event.data.rarity, claimedAtTick: event.tick }];
      break;
    }
    case "player.action": {
      if (!event.data.journalEntryId.trim() || !event.data.actionType.trim() || !event.data.title.trim() || !event.data.placeId.trim()) throw new Error("Player action event requires a journal ID, action type, title and place.");
      partition.actions[event.data.journalEntryId] = { actorId: event.actorId, actionType: event.data.actionType, title: event.data.title, summary: event.data.summary, placeId: event.data.placeId, tick: event.tick, sequence: event.sequence };
      break;
    }
    case "path.released": {
      if (event.scope !== "global") throw new Error("Class and profession availability must be global.");
      const key = `${event.data.pathKind}:${event.data.pathId}`;
      const holders = partition.pathHolders[key] ?? [];
      if (!holders.some((holder) => holder.characterId === event.data.characterId)) throw new Error("Character does not hold this class or profession.");
      const remaining = holders.filter((holder) => holder.characterId !== event.data.characterId);
      if (remaining.length) partition.pathHolders[key] = remaining;
      else delete partition.pathHolders[key];
      break;
    }
  }

  next.lastSequence = event.sequence;
  next.appliedEventIds.push(event.id);
  return next;
}

export function applyWorldEvents(state: WorldState, events: readonly WorldEvent[]): WorldState {
  return [...events].sort((a, b) => a.sequence - b.sequence).reduce(applyWorldEvent, state);
}

function overlay<T extends Record<string, unknown>>(target: T, source: T): T {
  return Object.assign(target, source);
}

export function readWorldProjection(state: WorldState, audience: WorldAudience): WorldProjection {
  const keys = ["global", `regional:${audience.regionId}`];
  if (audience.partyId) keys.push(`party:${audience.partyId}`);
  keys.push(`personal:${audience.playerId}`);
  const result = emptyPartition();
  for (const key of keys) {
    const partition = state.partitions[key];
    if (!partition) continue;
    overlay(result.npcs, partition.npcs);
    overlay(result.resources, partition.resources);
    overlay(result.discoveries, partition.discoveries);
    overlay(result.structures, partition.structures);
    overlay(result.markets, partition.markets);
    overlay(result.territories, partition.territories);
    overlay(result.pathHolders, partition.pathHolders);
    overlay(result.actions, partition.actions);
  }
  return result;
}

export function quoteMarketPrice(item: MarketItem): number {
  if (item.basePrice <= 0 || item.targetStock <= 0) throw new Error("Market base price and target stock must be positive.");
  const scarcity = item.targetStock / Math.max(item.stock, 1);
  const multiplier = Math.min(3, Math.max(0.5, scarcity));
  return Math.max(1, Math.round(item.basePrice * multiplier));
}
