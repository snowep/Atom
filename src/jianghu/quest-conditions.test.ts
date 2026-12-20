import assert from "node:assert/strict";
import test from "node:test";
import { createWorldState, applyWorldEvents, readWorldProjection, type WorldEvent } from "./world-simulation";
import { evaluateQuestCondition, resolveQuestBranches, type QuestCondition } from "./quest-conditions";

function event(overrides: Partial<WorldEvent> & Pick<WorldEvent, "type" | "data">): WorldEvent {
  return { id: "event-1", sequence: 1, tick: 1, scope: "global", actorId: "player-1", ...overrides } as WorldEvent;
}

function fixture() {
  const state = applyWorldEvents(createWorldState({
    resources: { "frost-lotus": { speciesId: "lotus", stock: 2, capacity: 5, regrowthIntervalTicks: 10, lastRegrowthTick: 0 } },
    markets: { "jade-gate:rice": { stock: 3, targetStock: 10, basePrice: 5 } },
  }), [
    event({ id: "death", sequence: 1, type: "npc.killed", data: { npcId: "watch-captain" } }),
    event({ id: "discovery", sequence: 2, type: "location.discovered", data: { locationId: "ice-cave" } }),
    event({ id: "bridge", sequence: 3, type: "infrastructure.destroyed", data: { structureId: "north-bridge" } }),
    event({ id: "territory", sequence: 4, type: "territory.captured", scope: "regional", scopeId: "north", data: { regionId: "white-ash-pass", factionId: "heavenly-demon" } }),
  ]);
  return readWorldProjection(state, { playerId: "player-1", regionId: "north" });
}

test("quest conditions read NPC, resource, discovery, infrastructure, market and faction facts", () => {
  const world = fixture();
  const conditions: QuestCondition[] = [
    { kind: "npc-status", npcId: "watch-captain", status: "dead" },
    { kind: "resource-stock", nodeId: "frost-lotus", operator: "gte", value: 2 },
    { kind: "location-discovered", locationId: "ice-cave" },
    { kind: "structure-status", structureId: "north-bridge", status: "destroyed" },
    { kind: "market-stock", marketId: "jade-gate", itemId: "rice", operator: "lt", value: 5 },
    { kind: "territory-controlled", regionId: "white-ash-pass", factionId: "heavenly-demon" },
  ];
  for (const condition of conditions) assert.equal(evaluateQuestCondition(condition, world), "true");
});

test("compound all, any and not conditions use three-valued logic", () => {
  const world = fixture();
  assert.equal(evaluateQuestCondition({
    kind: "all",
    conditions: [
      { kind: "npc-status", npcId: "watch-captain", status: "dead" },
      { kind: "location-discovered", locationId: "ice-cave" },
    ],
  }, world), "true");
  assert.equal(evaluateQuestCondition({
    kind: "any",
    conditions: [
      { kind: "npc-status", npcId: "missing", status: "dead" },
      { kind: "location-discovered", locationId: "ice-cave" },
    ],
  }, world), "true");
  assert.equal(evaluateQuestCondition({
    kind: "not",
    condition: { kind: "npc-status", npcId: "missing", status: "dead" },
  }, world), "unknown");
  assert.equal(evaluateQuestCondition({
    kind: "all",
    conditions: [
      { kind: "npc-status", npcId: "missing", status: "dead" },
      { kind: "location-discovered", locationId: "ice-cave" },
    ],
  }, world), "unknown");
});

test("unknown world facts do not become false and silently redirect a quest", () => {
  const world = fixture();
  const result = resolveQuestBranches([
    { id: "captain-survived", value: "rescue-route", when: { kind: "npc-status", npcId: "unknown-captain", status: "alive" } },
    { id: "fallback-route", value: "standard-route", when: { kind: "location-discovered", locationId: "ice-cave" } },
  ], world);
  assert.deepEqual(result, { status: "waiting", unresolvedBranchIds: ["captain-survived"] });
});

test("quest branches select the first satisfied branch in authored priority order", () => {
  const world = fixture();
  const result = resolveQuestBranches([
    { id: "justice", value: "justice-ending", when: { kind: "territory-controlled", regionId: "white-ash-pass", factionId: "justice-alliance" } },
    { id: "demon", value: "demon-ending", when: { kind: "territory-controlled", regionId: "white-ash-pass", factionId: "heavenly-demon" } },
  ], world, {}, "neutral-ending");
  assert.deepEqual(result, { status: "selected", branchId: "demon", value: "demon-ending" });
});

test("quest flags support persistent campaign-local decisions", () => {
  const world = fixture();
  const condition: QuestCondition = { kind: "quest-flag", flag: "spared-smuggler" };
  assert.equal(evaluateQuestCondition(condition, world), "unknown");
  assert.equal(evaluateQuestCondition(condition, world, { flags: { "spared-smuggler": true } }), "true");
  assert.equal(evaluateQuestCondition(condition, world, { flags: { "spared-smuggler": false } }), "false");
});

test("branch resolution uses fallback only when every authored branch is false", () => {
  const world = fixture();
  const result = resolveQuestBranches([
    { id: "justice", value: "justice", when: { kind: "territory-controlled", regionId: "white-ash-pass", factionId: "justice-alliance" } },
  ], world, {}, "independent");
  assert.deepEqual(result, { status: "fallback", value: "independent" });
  assert.deepEqual(resolveQuestBranches([], world), { status: "unmatched" });
});

test("quest completion dependencies remain unknown until the save supplies completion state", () => {
  const world = fixture();
  const condition: QuestCondition = { kind: "quest-completed", questId: "missing-patrol" };
  assert.equal(evaluateQuestCondition(condition, world), "unknown");
  assert.equal(evaluateQuestCondition(condition, world, { completedQuestIds: [] }), "false");
  assert.equal(evaluateQuestCondition(condition, world, { completedQuestIds: ["missing-patrol"] }), "true");
});
