import assert from "node:assert/strict";
import test from "node:test";
import {
  applyWorldEvent,
  applyWorldEvents,
  createWorldState,
  quoteMarketPrice,
  readWorldProjection,
  type WorldEvent,
} from "./world-simulation";

function event(overrides: Partial<WorldEvent> & Pick<WorldEvent, "type" | "data">): WorldEvent {
  return {
    id: "event-1",
    sequence: 1,
    tick: 1,
    scope: "global",
    actorId: "player-1",
    ...overrides,
  } as WorldEvent;
}

test("world events are idempotent and preserve their original actor", () => {
  const death = event({ type: "npc.killed", data: { npcId: "merchant-han" } });
  const state = applyWorldEvent(createWorldState(), death);
  assert.equal(applyWorldEvent(state, death), state);
  assert.deepEqual(state.partitions.global.npcs["merchant-han"], {
    status: "dead",
    killedBy: "player-1",
    deathEventId: "event-1",
  });
});

test("event batches are applied in authoritative sequence order", () => {
  const first = event({ id: "event-1", sequence: 1, type: "location.discovered", data: { locationId: "jade-cave" } });
  const second = event({ id: "event-2", sequence: 2, type: "infrastructure.destroyed", data: { structureId: "north-bridge" } });
  const state = applyWorldEvents(createWorldState(), [second, first]);
  assert.equal(state.lastSequence, 2);
  assert.equal(state.partitions.global.discoveries["jade-cave"]?.discoveredBy, "player-1");
  assert.equal(state.partitions.global.structures["north-bridge"]?.status, "destroyed");
});

test("resource harvesting depletes stock and regrowth is deterministic", () => {
  const state = createWorldState({
    resources: {
      "frost-lotus-pond": {
        speciesId: "frost-lotus",
        stock: 2,
        capacity: 5,
        regrowthIntervalTicks: 10,
        lastRegrowthTick: 0,
      },
    },
  });
  const harvested = event({
    id: "harvest-1",
    type: "resource.harvested",
    tick: 10,
    data: { nodeId: "frost-lotus-pond", quantity: 2 },
  });
  const afterHarvest = applyWorldEvent(state, harvested);
  assert.equal(afterHarvest.partitions.global.resources["frost-lotus-pond"]?.stock, 1);
  const later = applyWorldEvent(afterHarvest, event({
    id: "harvest-2",
    sequence: 2,
    tick: 30,
    type: "resource.harvested",
    data: { nodeId: "frost-lotus-pond", quantity: 2 },
  }));
  assert.equal(later.partitions.global.resources["frost-lotus-pond"]?.stock, 1);
});

test("harvest cannot exceed available stock and unknown nodes are rejected", () => {
  const state = createWorldState();
  assert.throws(() => applyWorldEvent(state, event({
    type: "resource.harvested",
    data: { nodeId: "missing", quantity: 1 },
  })), /Unknown resource node/);
});

test("regional, party and personal facts overlay global facts without leaking", () => {
  const globalDeath = event({ id: "global-death", sequence: 1, type: "npc.killed", data: { npcId: "bandit-chief" } });
  const regionalDiscovery = event({
    id: "regional-discovery", sequence: 2, scope: "regional", scopeId: "north",
    type: "location.discovered", data: { locationId: "ice-cave" },
  });
  const partyBridge = event({
    id: "party-bridge", sequence: 3, scope: "party", scopeId: "party-a",
    type: "infrastructure.destroyed", data: { structureId: "old-bridge" },
  });
  const personalSecret = event({
    id: "personal-secret", sequence: 4, scope: "personal", scopeId: "player-a",
    type: "location.discovered", data: { locationId: "private-shrine" },
  });
  const state = applyWorldEvents(createWorldState(), [globalDeath, regionalDiscovery, partyBridge, personalSecret]);
  const playerA = readWorldProjection(state, { playerId: "player-a", partyId: "party-a", regionId: "north" });
  const playerB = readWorldProjection(state, { playerId: "player-b", partyId: "party-b", regionId: "north" });
  assert.equal(playerA.npcs["bandit-chief"]?.status, "dead");
  assert.ok(playerA.discoveries["ice-cave"]);
  assert.ok(playerA.discoveries["private-shrine"]);
  assert.ok(playerA.structures["old-bridge"]);
  assert.equal(playerB.discoveries["private-shrine"], undefined);
  assert.equal(playerB.structures["old-bridge"], undefined);
});

test("market trades change stock and scarcity pricing deterministically", () => {
  const state = createWorldState({
    markets: { "jade-city:frost-lotus": { stock: 10, targetStock: 10, basePrice: 100 } },
  });
  const bought = applyWorldEvent(state, event({
    type: "market.traded",
    data: { marketId: "jade-city", itemId: "frost-lotus", direction: "purchase", quantity: 8 },
  }));
  const item = bought.partitions.global.markets["jade-city:frost-lotus"];
  assert.equal(item?.stock, 2);
  assert.equal(quoteMarketPrice(item!), 300);
  const sold = applyWorldEvent(bought, event({
    id: "sale-2", sequence: 2,
    type: "market.traded",
    data: { marketId: "jade-city", itemId: "frost-lotus", direction: "sale", quantity: 8 },
  }));
  assert.equal(sold.partitions.global.markets["jade-city:frost-lotus"]?.stock, 10);
  assert.equal(quoteMarketPrice(sold.partitions.global.markets["jade-city:frost-lotus"]), 100);
});

test("territory capture updates regional control without changing another region", () => {
  const state = applyWorldEvent(createWorldState(), event({
    scope: "regional", scopeId: "northern-marches",
    type: "territory.captured",
    data: { regionId: "white-ash-pass", factionId: "heavenly-demon" },
  }));
  const projection = readWorldProjection(state, { playerId: "p1", regionId: "northern-marches" });
  assert.equal(projection.territories["white-ash-pass"]?.controllerFactionId, "heavenly-demon");
  assert.equal(readWorldProjection(state, { playerId: "p2", regionId: "southern-provinces" }).territories["white-ash-pass"], undefined);
});

test("event sequences cannot be applied out of order", () => {
  const state = applyWorldEvent(createWorldState(), event({ sequence: 2, id: "event-2", type: "location.discovered", data: { locationId: "a" } }));
  assert.throws(() => applyWorldEvent(state, event({ sequence: 1, id: "event-1", type: "location.discovered", data: { locationId: "b" } })), /not newer/);
});

test("invalid harvest quantities and insufficient market stock are rejected", () => {
  const state = createWorldState({
    resources: { "herb-patch": { speciesId: "herb", stock: 1, capacity: 1, regrowthIntervalTicks: 10, lastRegrowthTick: 0 } },
    markets: { "town:ore": { stock: 1, targetStock: 5, basePrice: 10 } },
  });
  assert.throws(() => applyWorldEvent(state, event({ type: "market.traded", data: { marketId: "town", itemId: "ore", direction: "purchase", quantity: 2 } })), /Insufficient market stock/);
  assert.throws(() => applyWorldEvent(state, event({ type: "resource.harvested", data: { nodeId: "missing", quantity: 1 } })), /Unknown resource node/);
  assert.throws(() => applyWorldEvent(state, event({ type: "resource.harvested", data: { nodeId: "herb-patch", quantity: 0 } })), /positive integer/);
});

test("regional harvesting inherits the global resource definition but depletes only that region", () => {
  const seeded = createWorldState({
    resources: {
      "moon-herb-slope": {
        speciesId: "moon-herb",
        stock: 5,
        capacity: 5,
        regrowthIntervalTicks: 100,
        lastRegrowthTick: 0,
      },
    },
  });
  const northernHarvest = event({
    id: "north-harvest",
    scope: "regional",
    scopeId: "north",
    type: "resource.harvested",
    data: { nodeId: "moon-herb-slope", quantity: 3 },
  });
  const state = applyWorldEvent(seeded, northernHarvest);
  assert.equal(readWorldProjection(state, { playerId: "a", regionId: "north" }).resources["moon-herb-slope"]?.stock, 2);
  assert.equal(readWorldProjection(state, { playerId: "b", regionId: "south" }).resources["moon-herb-slope"]?.stock, 5);
});

test("a regional event cannot kill an NPC already killed globally", () => {
  const globalDeath = event({ id: "global-death", sequence: 1, type: "npc.killed", data: { npcId: "merchant-han" } });
  const state = applyWorldEvent(createWorldState(), globalDeath);
  assert.throws(() => applyWorldEvent(state, event({
    id: "regional-repeat",
    sequence: 2,
    scope: "regional",
    scopeId: "north",
    type: "npc.killed",
    data: { npcId: "merchant-han" },
  })), /already dead/);
});

test("legendary class and profession paths are globally unique and release on permanent death", () => {
  const first = event({ id: "claim-1", type: "path.claimed", data: { pathKind: "class", pathId: "sword-saint", characterId: "holder-1", rarity: "legendary" } });
  const claimed = applyWorldEvent(createWorldState(), first);
  assert.equal(readWorldProjection(claimed, { playerId: "p1", regionId: "north" }).pathHolders["class:sword-saint"]?.[0]?.characterId, "holder-1");
  assert.throws(() => applyWorldEvent(claimed, event({ id: "claim-2", sequence: 2, type: "path.claimed", data: { pathKind: "class", pathId: "sword-saint", characterId: "holder-2", rarity: "legendary" } })), /capacity/);
  const released = applyWorldEvent(claimed, event({ id: "release-1", sequence: 2, type: "path.released", data: { pathKind: "class", pathId: "sword-saint", characterId: "holder-1" } }));
  const successor = applyWorldEvent(released, event({ id: "claim-3", sequence: 3, type: "path.claimed", data: { pathKind: "class", pathId: "sword-saint", characterId: "holder-2", rarity: "legendary" } }));
  assert.equal(successor.partitions.global.pathHolders["class:sword-saint"]?.[0]?.characterId, "holder-2");
});

test("common paths are unlimited and limited rarities require authored capacities", () => {
  let state = createWorldState();
  state = applyWorldEvent(state, event({ id: "common-1", type: "path.claimed", data: { pathKind: "profession", pathId: "blacksmith", characterId: "a", rarity: "common" } }));
  state = applyWorldEvent(state, event({ id: "common-2", sequence: 2, type: "path.claimed", data: { pathKind: "profession", pathId: "blacksmith", characterId: "b", rarity: "common" } }));
  assert.equal(state.partitions.global.pathHolders["profession:blacksmith"]?.length, 2);
  assert.throws(() => applyWorldEvent(state, event({ id: "epic-no-cap", sequence: 3, type: "path.claimed", data: { pathKind: "profession", pathId: "master-smith", characterId: "c", rarity: "epic" } })), /must be authored/);
  state = applyWorldEvent(state, event({ id: "epic-cap", sequence: 3, type: "path.claimed", data: { pathKind: "profession", pathId: "master-smith", characterId: "c", rarity: "epic", holderLimit: 2 } }));
  state = applyWorldEvent(state, event({ id: "epic-cap-2", sequence: 4, type: "path.claimed", data: { pathKind: "profession", pathId: "master-smith", characterId: "d", rarity: "epic", holderLimit: 2 } }));
  assert.throws(() => applyWorldEvent(state, event({ id: "epic-cap-3", sequence: 5, type: "path.claimed", data: { pathKind: "profession", pathId: "master-smith", characterId: "e", rarity: "epic", holderLimit: 2 } })), /capacity/);
});

test("class and profession availability events cannot be scoped to one player or region", () => {
  assert.throws(() => applyWorldEvent(createWorldState(), event({
    scope: "personal", scopeId: "p1", type: "path.claimed",
    data: { pathKind: "class", pathId: "heavenly-doctor", characterId: "p1", rarity: "legendary" },
  })), /must be global/);
});
