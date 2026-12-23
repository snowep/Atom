import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "./engine";
import {
  advanceLivingWorld,
  catchUpLivingWorld,
  createInitialLivingWorldState,
  defeatLivingThreat,
  engageLivingThreat,
  recordLivingPlayerAction,
  releaseLivingThreat,
  returnMissingNpc,
  restoreLivingWorldState,
  type LivingActorSeed,
  type LivingWorldState,
} from "./living-world";

const allDayVillage = { morning: "village", afternoon: "village", evening: "village", night: "village" } as const;
const allDayForest = { morning: "forest", afternoon: "forest", evening: "forest", night: "forest" } as const;

function state(): LivingWorldState {
  return createInitialLivingWorldState(0);
}

function boarScenario(seed: number): LivingWorldState {
  const actors: LivingActorSeed[] = [
    {
      id: "lin", name: "Lin Zhaoyu", kind: "npc", homeLocationId: "village", locationId: "forest",
      present: true, schedule: allDayForest, relationships: { herbalist: 90, grandmother: 85 },
      behavior: { aggression: 12, caution: 28, curiosity: 88, sociability: 76, territoriality: 18, fearfulness: 54, hungerDrive: 58, wanderlust: 72 },
      exposure: 82, defense: 18, health: 100, maxHealth: 100, decisionIntervalMinutes: 60,
    },
    {
      id: "herbalist", name: "Mei Qinglan", kind: "npc", homeLocationId: "village", locationId: "village",
      present: true, schedule: allDayVillage, relationships: { lin: 90 },
      behavior: { aggression: 4, caution: 70, curiosity: 55, sociability: 72, territoriality: 18, fearfulness: 38, hungerDrive: 56, wanderlust: 18 },
      exposure: 50, defense: 42, health: 100, maxHealth: 100, decisionIntervalMinutes: 60,
    },
    {
      id: "grandmother", name: "Lin Yueqin", kind: "npc", homeLocationId: "village", locationId: "village",
      present: true, schedule: allDayVillage, relationships: { lin: 95 },
      behavior: { aggression: 2, caution: 82, curiosity: 32, sociability: 68, territoriality: 38, fearfulness: 48, hungerDrive: 52, wanderlust: 8 },
      exposure: 72, defense: 24, health: 100, maxHealth: 100, decisionIntervalMinutes: 60,
    },
  ];
  const world = createInitialLivingWorldState(0, actors);
  world.worldSeed = seed;
  world.locations.village.defense = 22;
  const boar = world.actors["iron-tusk-boar-king"];
  boar.nextDecisionMinute = 510;
  boar.decisionIntervalMinutes = 30;
  boar.behavior = { aggression: 78, caution: 55, curiosity: 28, sociability: 0, territoriality: 76, fearfulness: 38, hungerDrive: 68, wanderlust: 18 };
  boar.needs = { hunger: 74, fatigue: 10, fear: 0 };
  boar.targetLocationId = "village";
  world.threats["iron-tusk-boar-king"].attackChanceBasisPoints = 1_400;
  return world;
}

function predatorScenario(seed: number): LivingWorldState {
  const actors: LivingActorSeed[] = [
    {
      id: "lin", name: "Lin Zhaoyu", kind: "npc", homeLocationId: "village", locationId: "forest",
      present: true, schedule: allDayForest, relationships: { herbalist: 90 },
      behavior: { aggression: 4, caution: 24, curiosity: 80, sociability: 65, territoriality: 10, fearfulness: 60, hungerDrive: 50, wanderlust: 50 },
      exposure: 96, defense: 2, health: 12, maxHealth: 100, decisionIntervalMinutes: 60,
    },
    {
      id: "herbalist", name: "Mei Qinglan", kind: "npc", homeLocationId: "village", locationId: "forest",
      present: true, schedule: allDayForest, relationships: { lin: 90 },
      behavior: { aggression: 2, caution: 80, curiosity: 40, sociability: 80, territoriality: 12, fearfulness: 34, hungerDrive: 50, wanderlust: 10 },
      exposure: 18, defense: 88, health: 100, maxHealth: 100, decisionIntervalMinutes: 60,
    },
    {
      id: "forest-predator", name: "Forest Predator", kind: "monster", homeLocationId: "forest", locationId: "forest",
      present: true,
      behavior: { aggression: 100, caution: 0, curiosity: 10, sociability: 0, territoriality: 20, fearfulness: 0, hungerDrive: 100, wanderlust: 15 },
      needs: { hunger: 100, fatigue: 0, fear: 0 },
      exposure: 100, defense: 35, health: 100, maxHealth: 100, decisionIntervalMinutes: 30,
    },
  ];
  const world = createInitialLivingWorldState(0, actors);
  world.worldSeed = seed;
  world.actors["forest-predator"].nextDecisionMinute = 510;
  world.npcDeathConsequences = {
    lin: [{
      npcId: "herbalist",
      status: "missing",
      summary: "Mei Qinglan left to search for Lin Zhaoyu.",
      questBranches: { "disciple-training": "mentor-absent" },
      chanceBasisPoints: 7_000,
      requiredRelationship: 50,
    }],
  };
  return world;
}

test("combat inactivity applies one hostile damage tick per ten real minutes", () => {
  const initial = state();
  initial.combat = { active: true, enemyId: "iron-tusk", enemyName: "Iron-Tusk Boar King", enemyDamage: 12, lastPlayerActionAtMs: 0, nextIdleDamageAtMs: 600_000 };
  const advanced = advanceLivingWorld(initial, 1_800_000);
  assert.equal(advanced.playerHealth, 64);
  assert.equal(advanced.events.filter((entry) => entry.kind === "combat.idle-damage").length, 3);
  assert.equal(advanceLivingWorld(advanced, 1_800_000).playerHealth, 64);
});

test("a valid action resets the combat inactivity deadline", () => {
  const initial = state();
  initial.lastRealTimeMs = 300_000;
  initial.combat = { active: true, enemyId: "iron-tusk", enemyName: "Iron-Tusk Boar King", enemyDamage: 12, lastPlayerActionAtMs: 0, nextIdleDamageAtMs: 600_000 };
  assert.equal(advanceLivingWorld(recordLivingPlayerAction(initial, 300_000), 850_000).playerHealth, 100);
});

test("the same living-world seed replays identical entity choices and outcomes", () => {
  const first = advanceLivingWorld(boarScenario(9127), 300_000, { gameMinutesPerRealMinute: 60 });
  const second = advanceLivingWorld(boarScenario(9127), 300_000, { gameMinutesPerRealMinute: 60 });
  assert.deepEqual(first, second);
});

test("a settlement attack is a situational possibility, not a guaranteed story beat", () => {
  const outcomes = Array.from({ length: 192 }, (_, index) =>
    advanceLivingWorld(boarScenario(index + 1), 300_000, { gameMinutesPerRealMinute: 60 }),
  );
  const attacks = outcomes.filter((world) => world.attackedSettlements.includes("village"));
  const peaceful = outcomes.filter((world) => !world.attackedSettlements.includes("village"));
  assert.ok(attacks.length > 0, "some circumstances should allow the boar king to attack");
  assert.ok(peaceful.length > 0, "other circumstances should leave Willowbank un-attacked");
  assert.ok(attacks.some((world) => world.events.some((event) => event.kind === "npc.killed")));
  assert.ok(attacks.some((world) => !world.events.some((event) => event.kind === "npc.killed")), "an attack need not kill a resident");
});

test("a nearby predator can kill a vulnerable NPC and may cause a relationship-based search consequence", () => {
  const outcomes = Array.from({ length: 192 }, (_, index) =>
    advanceLivingWorld(predatorScenario(index + 1), 30_000, { gameMinutesPerRealMinute: 60 }),
  );
  const linDeaths = outcomes.filter((world) => world.npcStatus.lin === "dead");
  assert.ok(linDeaths.length > 0);
  assert.ok(linDeaths.some((world) => world.npcStatus.herbalist === "missing"));
  assert.ok(linDeaths.some((world) => world.npcStatus.herbalist === "alive"), "the dependent NPC's response is also conditional");
});

test("NPC schedules move agents between connected locations instead of teleporting", () => {
  const schedule = { morning: "forest", afternoon: "village", evening: "village", night: null } as const;
  const world = createInitialLivingWorldState(0, [{
    id: "traveller", name: "Scheduled Traveller", kind: "npc",
    homeLocationId: "village", locationId: "forest", present: true, schedule,
    behavior: { aggression: 2, caution: 60, curiosity: 50, sociability: 50, territoriality: 8, fearfulness: 30, hungerDrive: 50, wanderlust: 20 },
    decisionIntervalMinutes: 60,
  }]);
  const advanced = advanceLivingWorld(world, 180_000, { gameMinutesPerRealMinute: 60 });
  assert.equal(advanced.actors.traveller.locationId, "village");
  assert.equal(advanced.actors.traveller.present, true);
  assert.equal(advanced.actors.traveller.targetQuestId, undefined);
  assert.ok(advanced.events.some((event) => event.kind === "actor.moved" && event.actorId === "traveller"));
});

test("wildlife and hostile entities have autonomous needs and decision records", () => {
  const world = createInitialLivingWorldState(0, [{
    id: "hungry-hare", name: "Hungry Hare", kind: "wildlife",
    homeLocationId: "forest", locationId: "forest", present: true,
    behavior: { aggression: 0, caution: 80, curiosity: 30, sociability: 30, territoriality: 0, fearfulness: 70, hungerDrive: 100, wanderlust: 40 },
    needs: { hunger: 100, fatigue: 0, fear: 0 }, decisionIntervalMinutes: 30,
  }]);
  world.actors["hungry-hare"].nextDecisionMinute = 510;
  const forageResults = Array.from({ length: 128 }, (_, index) => {
    const candidate = structuredClone(world);
    candidate.worldSeed = index + 1;
    return advanceLivingWorld(candidate, 30_000, { gameMinutesPerRealMinute: 60 });
  });
  assert.ok(forageResults.some((advanced) => advanced.events.some((event) => event.actorId === "hungry-hare" && event.kind === "actor.foraged")));
  assert.ok(forageResults.some((advanced) => !advanced.events.some((event) => event.actorId === "hungry-hare" && event.kind === "actor.foraged")));
});

test("fractional game minutes carry across short updates", () => {
  const initial = state();
  const first = advanceLivingWorld(initial, 30_000);
  const second = advanceLivingWorld(first, 60_000);
  assert.equal(first.worldMinute, 481);
  assert.equal(first.elapsedRemainderMs, 30_000);
  assert.equal(second.worldMinute, 483);
  assert.equal(second.elapsedRemainderMs, 0);
});

test("clock remainder survives save restoration and the next tick completes the carried minute", () => {
  const partial = advanceLivingWorld(state(), 10_000);
  assert.equal(partial.worldMinute, 480);
  assert.equal(partial.elapsedRemainderMs, 30_000);

  const restored = restoreLivingWorldState(JSON.parse(JSON.stringify(partial)));
  assert.equal(restored.lastRealTimeMs, 10_000);
  assert.equal(restored.elapsedRemainderMs, 30_000);

  const completed = advanceLivingWorld(restored, 20_000);
  assert.equal(completed.worldMinute, 481);
  assert.equal(completed.elapsedRemainderMs, 0);
});

test("same-timestamp replay and wall-clock rollback do not advance or duplicate world time", () => {
  const first = advanceLivingWorld(state(), 90_000);
  assert.deepEqual(catchUpLivingWorld(first, 90_000), first);
  assert.deepEqual(catchUpLivingWorld(first, 60_000), first);
});

test("the living-world reducer uses the configured integer game-time ratio", () => {
  const initial = state();
  const advanced = advanceLivingWorld(initial, 60_000, { gameMinutesPerRealMinute: 5 });
  assert.equal(advanced.worldMinute, initial.worldMinute + 5);
  assert.equal(advanced.elapsedRemainderMs, 0);
  assert.throws(() => advanceLivingWorld(initial, 60_000, { gameMinutesPerRealMinute: 2.5 }));
});

test("defeating the Iron-Tusk threat prevents its next actions and opens the success branch", () => {
  const initial = boarScenario(1);
  const defeated = defeatLivingThreat(initial, "iron-tusk-boar-king", 0);
  const advanced = advanceLivingWorld(defeated, 300_000, { gameMinutesPerRealMinute: 60 });
  assert.equal(advanced.threats["iron-tusk-boar-king"].status, "defeated");
  assert.equal(advanced.actors["iron-tusk-boar-king"].status, "dead");
  assert.equal(advanced.questBranches.herbalist, "boar-king-defeated");
  assert.deepEqual(advanced.attackedSettlements, []);
});

test("an engaged threat pauses its autonomous decisions until combat ends", () => {
  const initial = boarScenario(8);
  const engaged = engageLivingThreat(initial, "iron-tusk-boar-king");
  const waiting = advanceLivingWorld(engaged, 300_000, { gameMinutesPerRealMinute: 60 });
  assert.equal(waiting.threats["iron-tusk-boar-king"].status, "engaged");
  assert.equal(waiting.actors["iron-tusk-boar-king"].locationId, "forest");
  assert.deepEqual(waiting.attackedSettlements, []);
  const released = releaseLivingThreat(waiting, "iron-tusk-boar-king");
  assert.equal(released.actors["iron-tusk-boar-king"].engaged, false);
  assert.equal(released.actors["iron-tusk-boar-king"].nextDecisionMinute, released.worldMinute + released.actors["iron-tusk-boar-king"].decisionIntervalMinutes);
});

test("long offline absences are fully processed in bounded catch-up batches", () => {
  const year = 365 * 24 * 60 * 60 * 1000;
  const advanced = catchUpLivingWorld(state(), year);
  assert.equal(advanced.lastRealTimeMs, year);
  assert.equal(advanced.worldMinute, 480 + 365 * 24 * 60 * 3);
});

test("a missing NPC can return through a later story branch but a dead NPC cannot", () => {
  const initial = createInitialLivingWorldState(0, [{
    id: "herbalist", name: "Mei Qinglan", kind: "npc", homeLocationId: "village", locationId: "forest",
    present: false, behavior: { aggression: 4, caution: 70, curiosity: 55, sociability: 72, territoriality: 18, fearfulness: 38, hungerDrive: 56, wanderlust: 18 },
  }]);
  initial.actors.herbalist.status = "missing";
  initial.actors.herbalist.present = false;
  initial.npcStatus.herbalist = "missing";
  const returned = returnMissingNpc(initial, "herbalist", "Mei Qinglan", "disciple-training", "mentor-returned", 0);
  assert.equal(returned.npcStatus.herbalist, "alive");
  assert.equal(returned.actors.herbalist.status, "alive");
  assert.equal(returned.questBranches["disciple-training"], "mentor-returned");
  assert.ok(returned.events.some((entry) => entry.kind === "npc.returned"));
  const deadState = structuredClone(initial);
  deadState.npcStatus.herbalist = "dead";
  deadState.actors.herbalist.status = "dead";
  const dead = returnMissingNpc(deadState, "herbalist", "Mei Qinglan", "disciple-training", "mentor-returned", 0);
  assert.equal(dead.npcStatus.herbalist, "dead");
});

test("legacy NPC deaths and missing states survive actor seeding during v16-to-v17 migration",()=>{
  const raw=state();
  raw.npcStatus.lin="dead";
  raw.npcStatus.herbalist="missing";
  delete (raw as Partial<LivingWorldState>).actors;
  const restored=restoreLivingWorldState(raw,[
    { id:"lin",name:"Lin Zhaoyu",kind:"npc",homeLocationId:"village",locationId:"forest",present:true,behavior:{aggression:10,caution:50,curiosity:50,sociability:50,territoriality:10,fearfulness:50,hungerDrive:50,wanderlust:50} },
    { id:"herbalist",name:"Mei Qinglan",kind:"npc",homeLocationId:"village",locationId:"village",present:true,behavior:{aggression:5,caution:60,curiosity:50,sociability:60,territoriality:10,fearfulness:30,hungerDrive:50,wanderlust:20} },
  ]);
  assert.equal(restored.npcStatus.lin,"dead");
  assert.equal(restored.actors.lin.status,"dead");
  assert.equal(restored.actors.lin.present,false);
  assert.equal(restored.npcStatus.herbalist,"missing");
  assert.equal(restored.actors.herbalist.status,"missing");
  assert.equal(restored.actors.herbalist.present,false);
});

test("legacy threat progress migrates into its autonomous actor rather than resetting its route",()=>{
  const raw=state();
  delete (raw as Partial<LivingWorldState>).actors;
  raw.worldMinute=720;
  raw.threats["iron-tusk-boar-king"].locationId="valley";
  raw.threats["iron-tusk-boar-king"].nextAdvanceMinute=780;
  raw.threats["iron-tusk-boar-king"].pressure=75;
  const restored=restoreLivingWorldState(raw);
  const actor=restored.actors["iron-tusk-boar-king"];
  assert.equal(actor.locationId,"valley");
  assert.equal(actor.nextDecisionMinute,780);
  assert.equal(actor.targetLocationId,"village");
});

test("legacy world records restore with the seeded entity population", () => {
  const restored = createInitialLivingWorldState(0, [{ id: "village-person", name: "Village Person", kind: "npc", homeLocationId: "village", locationId: "village", present: true, schedule: allDayVillage, behavior: { aggression: 0, caution: 50, curiosity: 50, sociability: 50, territoriality: 0, fearfulness: 20, hungerDrive: 50, wanderlust: 10 } }]);
  const raw = JSON.parse(JSON.stringify(restored)) as Record<string, unknown>;
  delete raw.actors;
  const migrated = restoreLivingWorldState(raw, [{ id: "village-person", name: "Village Person", kind: "npc", homeLocationId: "village", locationId: "village", present: true, schedule: allDayVillage, behavior: { aggression: 0, caution: 50, curiosity: 50, sociability: 50, territoriality: 0, fearfulness: 20, hungerDrive: 50, wanderlust: 10 } }]);
  assert.ok(migrated.actors["village-person"]);
});


test("an off-schedule NPC checks a newly unlocked evening schedule at the next interval", () => {
  const neverScheduled = { morning: null, afternoon: null, evening: null, night: null } as const;
  const eveningSchedule = { morning: null, afternoon: null, evening: "shrine", night: null } as const;
  const initial = createInitialLivingWorldState(0, [{
    id: "flagged-sage",
    name: "Flagged Sage",
    kind: "npc",
    homeLocationId: "shrine",
    locationId: "shrine",
    present: false,
    schedule: neverScheduled,
    scheduleOverrides: [{ flag: "sage-unlocked", schedule: eveningSchedule }],
    behavior: { aggression: 0, caution: 80, curiosity: 20, sociability: 20, territoriality: 0, fearfulness: 20, hungerDrive: 20, wanderlust: 0 },
  }]);

  const beforeUnlock = advanceLivingWorld(initial, 660_000, { gameMinutesPerRealMinute: 60 });
  assert.equal(beforeUnlock.worldMinute, 1_140);
  assert.equal(beforeUnlock.actors["flagged-sage"].nextDecisionMinute, 1_200);
  assert.equal(beforeUnlock.actors["flagged-sage"].present, false);

  const afterUnlock = advanceLivingWorld(beforeUnlock, 720_000, { gameMinutesPerRealMinute: 60 }, { flags: ["sage-unlocked"] });
  assert.equal(afterUnlock.worldMinute, 1_200);
  assert.equal(afterUnlock.actors["flagged-sage"].present, true);
  assert.equal(afterUnlock.actors["flagged-sage"].locationId, "shrine");
  assert.equal(afterUnlock.actors["flagged-sage"].nextDecisionMinute, 1_260);
});

test("the living-world event ledger remains bounded while new events are appended", () => {
  const initial = state();
  initial.events = Array.from({ length: 2_000 }, (_, index) => ({
    id: "fixture:" + index,
    minute: index,
    kind: "actor.moved",
    actorId: "fixture",
    targetId: "village",
    summary: "Retained fixture event.",
  })) as LivingWorldState["events"];
  initial.combat = {
    active: true,
    enemyId: "iron-tusk-boar-king",
    enemyName: "Iron-Tusk Boar King",
    enemyDamage: 1,
    lastPlayerActionAtMs: 0,
    nextIdleDamageAtMs: 600_000,
  };

  const advanced = advanceLivingWorld(initial, 600_000);
  assert.equal(advanced.events.length, 2_000);
  assert.equal(advanced.events[0]?.id, "fixture:1");
  assert.equal(advanced.events.at(-1)?.id, "combat.idle-damage:iron-tusk-boar-king:player:510");
});


test("the default region-one population catches up within the event retention bound", () => {
  const initial = fresh("Offline Population Tester").livingWorld;
  const initialActorCount = Object.keys(initial.actors).length;
  assert.ok(initialActorCount > 20, "the fixture must include the full authored actor population");

  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  const advanced = catchUpLivingWorld(initial, thirtyDays);

  assert.equal(advanced.lastRealTimeMs, thirtyDays);
  assert.ok(Object.keys(advanced.actors).length >= initialActorCount);
  assert.ok(advanced.worldMinute > initial.worldMinute);
  assert.ok(advanced.events.length <= 2_000, "offline event history must remain bounded");
});


function rescueScenario(): LivingWorldState {
  const world = createInitialLivingWorldState(0, [{
    id: "lin", name: "Lin Zhaoyu", kind: "npc",
    homeLocationId: "village", locationId: "forest", present: true, schedule: allDayForest,
    behavior: { aggression: 0, caution: 60, curiosity: 40, sociability: 30, territoriality: 8, fearfulness: 18, hungerDrive: 0, wanderlust: 8 },
    needs: { hunger: 0, fatigue: 0, fear: 0 }, exposure: 20, defense: 80, health: 100, maxHealth: 100,
    decisionIntervalMinutes: 60,
  }]);
  const boar = world.actors["iron-tusk-boar-king"];
  boar.behavior.aggression = 0;
  boar.behavior.hungerDrive = 0;
  boar.needs.hunger = 0;
  boar.needs.fear = 100;
  return world;
}

test("first contact locates Lin and the same Boar King at the ruined shrine", () => {
  const advanced = advanceLivingWorld(rescueScenario(), 0, {}, { flags: ["boar-king-spotted", "lin-at-shrine"] });
  assert.equal(advanced.actors.lin.locationId, "shrine");
  assert.equal(advanced.actors["iron-tusk-boar-king"].locationId, "shrine");
  assert.equal(advanced.actors["iron-tusk-boar-king"].status, "alive");
});

test("untreated Lin can die permanently from injuries while the player is away", () => {
  const advanced = advanceLivingWorld(rescueScenario(), 25 * 60_000, { gameMinutesPerRealMinute: 60 }, {
    flags: ["boar-king-spotted", "lin-at-shrine", "lin-injured"],
  });
  assert.equal(advanced.npcStatus.lin, "dead");
  assert.equal(advanced.actors.lin.status, "dead");
  assert.ok(advanced.events.some((event) => event.kind === "npc.killed" && event.targetId === "lin"));
});

test("treatment slows Lin's injury clock and does not kill or despawn the Boar King", () => {
  const flags = ["boar-king-spotted", "lin-at-shrine", "lin-injured", "lin-treated"];
  const advanced = advanceLivingWorld(rescueScenario(), 25 * 60_000, { gameMinutesPerRealMinute: 60 }, { flags });
  assert.equal(advanced.npcStatus.lin, "alive");
  assert.ok((advanced.actors.lin.injurySeverity ?? 100) < 100);
  assert.equal(advanced.actors["iron-tusk-boar-king"].status, "alive");
});

test("mine choices alter forest food availability and Boar King pressure only once", () => {
  const initial = state();
  const exploited = advanceLivingWorld(initial, 0, {}, { flags: ["mine-exploited"] });
  const stabilized = advanceLivingWorld(initial, 0, {}, { flags: ["mine-stabilized"] });
  assert.ok(exploited.locations.forest.foodAvailability < initial.locations.forest.foodAvailability);
  assert.ok(exploited.actors["iron-tusk-boar-king"].behavior.aggression > initial.actors["iron-tusk-boar-king"].behavior.aggression);
  assert.ok(stabilized.locations.forest.foodAvailability > initial.locations.forest.foodAvailability);
  assert.ok(stabilized.actors["iron-tusk-boar-king"].behavior.aggression < initial.actors["iron-tusk-boar-king"].behavior.aggression);
  assert.deepEqual(advanceLivingWorld(exploited, 0, {}, { flags: ["mine-exploited"] }), exploited);
});


test("autonomous predator decisions accept a constrained policy scorer without delegating world effects", () => {
  const world = predatorScenario(1234);
  const predator = world.actors["forest-predator"];
  predator.behavior = { aggression: 100, caution: 0, curiosity: 10, sociability: 0, territoriality: 20, fearfulness: 0, hungerDrive: 100, wanderlust: 15 };
  const before = world.actors.lin.health;
  world.actors.lin.memories = [{ minute: 480, kind: "lin-private-route", summary: "Only Lin knows this route.", relatedActorId: "shrine" }];
  predator.memories = [{ minute: 480, kind: "predator-saw-footprints", summary: "The predator saw tracks.", relatedActorId: "lin" }];
  const avoidPolicy = {
    version: "test-avoid-policy",
    scoreActions: (_observation: unknown, actions: readonly { id: string }[]) =>
      Object.fromEntries(actions.map((action) => [action.id, action.id.startsWith("avoid:") ? 100 : 0])),
  };
  const advanced = advanceLivingWorld(world, 30_000, { gameMinutesPerRealMinute: 60 }, { npcPolicy: avoidPolicy });
  assert.equal(advanced.actors.lin.health, before);
  assert.equal(advanced.actors["forest-predator"].status, "alive");
  const trace = advanced.npcDecisionTraces?.find((entry) => entry.actorId === "forest-predator");
  assert.ok(trace);
  assert.deepEqual(trace.knownFactIds, ["predator-saw-footprints:lin"]);
  assert.equal(trace.knownFactIds.includes("lin-private-route:shrine"), false);
  assert.ok(trace.observationFingerprint.startsWith("fnv1a32-"));
  assert.deepEqual(trace.candidateActionIds, ["attack:lin", "avoid:lin"]);
});


test("NPC decision provenance survives save restoration and malformed traces are discarded", () => {
  const world = predatorScenario(5678);
  const predator = world.actors["forest-predator"];
  predator.memories = [{ minute: 480, kind: "heard-river", summary: "Water nearby.", relatedActorId: "river" }];
  const advanced = advanceLivingWorld(world, 30_000, { gameMinutesPerRealMinute: 60 });
  assert.equal(advanced.npcDecisionTraces?.length, 1);

  const raw = JSON.parse(JSON.stringify(advanced)) as Record<string, unknown>;
  const validTraces = Array.isArray(raw.npcDecisionTraces) ? raw.npcDecisionTraces : [];
  raw.npcDecisionTraces = [...validTraces, { actorId: "tampered", selectedActionId: "not-a-candidate" }];
  const restored = restoreLivingWorldState(raw);

  assert.deepEqual(restored.npcDecisionTraces, advanced.npcDecisionTraces);
  assert.equal(restored.npcDecisionTraces?.[0].observationFingerprint, advanced.npcDecisionTraces?.[0].observationFingerprint);
});

test("ordinary NPC schedules continue without a quest target or quest flags", () => {
  const world = createInitialLivingWorldState(0, [{
    id: "unassigned-worker",
    name: "Unassigned Worker",
    kind: "npc",
    homeLocationId: "village",
    locationId: "forest",
    present: true,
    schedule: { morning: "forest", afternoon: "village", evening: "village", night: "village" },
    behavior: { aggression: 0, caution: 60, curiosity: 45, sociability: 55, territoriality: 10, fearfulness: 20, hungerDrive: 40, wanderlust: 15 },
    decisionIntervalMinutes: 60,
  }]);
  assert.equal(world.actors["unassigned-worker"].targetQuestId, undefined);

  const advanced = advanceLivingWorld(world, 180_000, { gameMinutesPerRealMinute: 60 });
  assert.equal(advanced.actors["unassigned-worker"].targetQuestId, undefined);
  assert.ok(advanced.events.some((event) => event.kind === "actor.moved" && event.actorId === "unassigned-worker"));
});


test("persisted NPC decision traces remain bounded to the latest 512 entries", () => {
  const world = predatorScenario(9012);
  world.npcDecisionTraces = Array.from({ length: 512 }, (_, index) => ({
    actorId: "prior-actor",
    decisionIndex: index,
    worldMinute: 480,
    policyVersion: "utility-v1",
    observationFingerprint: "fnv1a32-00000000",
    knownFactIds: [],
    goalIds: [],
    candidateActionIds: ["rest"],
    ranking: [{ actionId: "rest", score: 0, reasons: [] }],
    selectedActionId: "rest",
    fallbackUsed: true,
  }));
  const advanced = advanceLivingWorld(world, 30_000, { gameMinutesPerRealMinute: 60 });
  assert.equal(advanced.npcDecisionTraces?.length, 512);
  assert.equal(advanced.npcDecisionTraces?.[0].decisionIndex, 1);
  assert.equal(advanced.npcDecisionTraces?.at(-1)?.actorId, "forest-predator");
});
