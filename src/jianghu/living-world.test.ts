import assert from "node:assert/strict";
import test from "node:test";
import { advanceLivingWorld, catchUpLivingWorld, createInitialLivingWorldState, defeatLivingThreat, engageLivingThreat, recordLivingPlayerAction, releaseLivingThreat, returnMissingNpc, type LivingWorldState } from "./living-world";
function state(overrides: Partial<LivingWorldState> = {}): LivingWorldState {
  return { lastRealTimeMs: 0, worldMinute: 0, elapsedRemainderMs: 0, playerHealth: 100, playerDead: false, combat: null, threats: {}, npcStatus: { "village-healer": "alive", "village-elder": "alive" }, npcDeathConsequences: {}, questBranches: { "missing-herbalist": "rescue" }, attackedSettlements: [], events: [], ...overrides };
}
function boarThreat(nextAdvanceMinute: number) {
  return { id: "iron-tusk-boar-king", name: "Iron-Tusk Boar King", status: "active" as const, locationId: "whispering-bamboo-forest", destinationId: "willowbank-village", pressure: 0, attackPower: 50, nextAdvanceMinute, intervalMinutes: 30, protectedNpcIds: ["village-healer", "village-elder"], questId: "missing-herbalist", successBranch: "king-defeated", failureBranch: "village-attack" };
}
test("combat inactivity applies one hostile damage tick per ten real minutes", () => {
  const initial = state({ combat: { active: true, enemyId: "iron-tusk", enemyName: "Iron-Tusk Boar King", enemyDamage: 12, lastPlayerActionAtMs: 0, nextIdleDamageAtMs: 600_000 } });
  const advanced = advanceLivingWorld(initial, 1_800_000);
  assert.equal(advanced.playerHealth, 64);
  assert.equal(advanced.events.filter((entry) => entry.kind === "combat.idle-damage").length, 3);
  assert.equal(advanceLivingWorld(advanced, 1_800_000).playerHealth, 64);
});
test("a valid action resets the combat inactivity deadline", () => {
  const initial = state({ lastRealTimeMs: 300_000, combat: { active: true, enemyId: "iron-tusk", enemyName: "Iron-Tusk Boar King", enemyDamage: 12, lastPlayerActionAtMs: 0, nextIdleDamageAtMs: 600_000 } });
  assert.equal(advanceLivingWorld(recordLivingPlayerAction(initial, 300_000), 850_000).playerHealth, 100);
});
test("an undefeated threat can attack a village, kill NPCs and redirect a quest", () => {
  const advanced = advanceLivingWorld(state({ threats: { "iron-tusk-boar-king": boarThreat(30) } }), 1_200_000);
  assert.deepEqual(advanced.attackedSettlements, ["willowbank-village"]);
  assert.equal(advanced.npcStatus["village-healer"], "dead");
  assert.equal(advanced.npcStatus["village-elder"], "dead");
  assert.equal(advanced.questBranches["missing-herbalist"], "village-attack");
});
test("defeating a threat before its deadline protects the village and selects the success branch", () => {
  const defeated = defeatLivingThreat(state({ threats: { "iron-tusk-boar-king": boarThreat(90) } }), "iron-tusk-boar-king", 600_000);
  const advanced = advanceLivingWorld(defeated, 1_800_000);
  assert.deepEqual(advanced.attackedSettlements, []);
  assert.equal(advanced.npcStatus["village-healer"], "alive");
  assert.equal(advanced.questBranches["missing-herbalist"], "king-defeated");
});
test("offline catch-up is bounded and initial world has the authored boar threat", () => {
  const advanced = advanceLivingWorld(state(), 365 * 24 * 60 * 60 * 1000);
  assert.equal(advanced.lastRealTimeMs, 30 * 24 * 60 * 60 * 1000);
  assert.ok(createInitialLivingWorldState().threats["iron-tusk-boar-king"]);
});

test("fractional game minutes carry across short updates", () => {
  const first = advanceLivingWorld(state(), 30_000);
  const second = advanceLivingWorld(first, 60_000);
  assert.equal(first.worldMinute, 1);
  assert.equal(first.elapsedRemainderMs, 30_000);
  assert.equal(second.worldMinute, 3);
  assert.equal(second.elapsedRemainderMs, 0);
});

test("an NPC death can cascade into another NPC becoming missing and a second quest branching", () => {
  const initial = state({
    npcStatus: { lin: "alive", herbalist: "alive" },
    npcDeathConsequences: { lin: [{ npcId: "herbalist", status: "missing", summary: "The healer leaves to search for Lin.", questBranches: { "disciple-training": "mentor-absent" } }] },
    threats: { "iron-tusk-boar-king": { ...boarThreat(30), protectedNpcIds: ["lin"], casualtyCount: 1 } },
  });
  const advanced = advanceLivingWorld(initial, 1_200_000);
  assert.equal(advanced.npcStatus.lin, "dead");
  assert.equal(advanced.npcStatus.herbalist, "missing");
  assert.equal(advanced.questBranches["disciple-training"], "mentor-absent");
  assert.ok(advanced.events.some((entry) => entry.kind === "npc.missing" && entry.targetId === "herbalist"));
});

test("long offline absences are fully processed in bounded catch-up batches", () => {
  const year = 365 * 24 * 60 * 60 * 1000;
  const advanced = catchUpLivingWorld(state(), year);
  assert.equal(advanced.lastRealTimeMs, year);
  assert.equal(advanced.worldMinute, 365 * 24 * 60 * 3);
});

test("an engaged Iron-Tusk Boar King pauses its settlement deadline until combat ends", () => {
  const initial = state({ threats: { "iron-tusk-boar-king": boarThreat(30) } });
  const engaged = engageLivingThreat(initial, "iron-tusk-boar-king");
  const waiting = advanceLivingWorld(engaged, 1_200_000);
  assert.equal(waiting.threats["iron-tusk-boar-king"].status, "engaged");
  assert.deepEqual(waiting.attackedSettlements, []);
  const defeated = defeatLivingThreat(waiting, "iron-tusk-boar-king", 1_200_000);
  assert.equal(defeated.threats["iron-tusk-boar-king"].status, "defeated");
  assert.equal(defeated.questBranches["missing-herbalist"], "king-defeated");
  assert.deepEqual(defeated.attackedSettlements, []);
});
test("retreat releases an engaged threat and restarts its approach interval", () => {
  const initial = state({ threats: { "iron-tusk-boar-king": boarThreat(30) } });
  const released = releaseLivingThreat(engageLivingThreat(initial, "iron-tusk-boar-king"), "iron-tusk-boar-king");
  assert.equal(released.threats["iron-tusk-boar-king"].status, "active");
  assert.equal(released.threats["iron-tusk-boar-king"].nextAdvanceMinute, 30);
});
test("a missing NPC can return through a later story branch but a dead NPC cannot", () => {
  const initial = state({ npcStatus: { herbalist: "missing", lin: "dead" }, npcDeathConsequences: {} });
  const returned = returnMissingNpc(initial, "herbalist", "Mei Qinglan", "disciple-training", "mentor-returned", 0);
  assert.equal(returned.npcStatus.herbalist, "alive");
  assert.equal(returned.questBranches["disciple-training"], "mentor-returned");
  assert.ok(returned.events.some((entry) => entry.kind === "npc.returned"));
  const dead = returnMissingNpc({ ...initial, npcStatus: { herbalist: "dead", lin: "dead" } }, "herbalist", "Mei Qinglan", "disciple-training", "mentor-returned", 0);
  assert.equal(dead.npcStatus.herbalist, "dead");
});
