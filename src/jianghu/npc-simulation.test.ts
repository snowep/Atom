import assert from "node:assert/strict";
import test from "node:test";
import {
  NPC_SIMULATION_TRACE_SCHEMA,
  runHeadlessNpcSimulation,
  type NpcSimulationTraceRecord,
} from "./npc-simulation";
import type { LivingActorSeed } from "./living-world";

const behavior: LivingActorSeed["behavior"] = {
  aggression: 20,
  caution: 55,
  curiosity: 45,
  sociability: 50,
  territoriality: 15,
  fearfulness: 35,
  hungerDrive: 50,
  wanderlust: 20,
};

function smallScenario(): LivingActorSeed[] {
  return [
    {
      id: "test-predator",
      name: "Test Predator",
      kind: "monster",
      homeLocationId: "forest",
      locationId: "forest",
      present: true,
      behavior: { ...behavior, aggression: 82, hungerDrive: 75 },
      health: 100,
      maxHealth: 100,
      decisionIntervalMinutes: 30,
    },
    {
      id: "test-resident",
      name: "Test Resident",
      kind: "npc",
      homeLocationId: "forest",
      locationId: "forest",
      present: true,
      schedule: { morning: "forest", afternoon: "forest", evening: "forest", night: "forest" },
      behavior: { ...behavior, aggression: 0 },
      health: 100,
      maxHealth: 100,
      decisionIntervalMinutes: 60,
    },
  ];
}

function collect(seed: number) {
  const traces: NpcSimulationTraceRecord[] = [];
  const summaries = runHeadlessNpcSimulation({
    episodes: 1,
    gameDays: 1,
    startingSeed: seed,
    actorSeeds: smallScenario(),
    onTrace: (record) => traces.push(record),
  });
  return { traces, summaries };
}

test("headless episodes replay byte-for-byte from the same seed and configuration", () => {
  const first = collect(1_234);
  const second = collect(1_234);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.ok(first.traces.length > 0, "the seeded predator scenario should emit policy decision traces");
  assert.equal(first.traces[0].schemaVersion, NPC_SIMULATION_TRACE_SCHEMA);
  assert.equal(first.summaries[0].worldSeed, 1_234);
  assert.equal(first.summaries[0].simulatedGameDays, 1);
});

test("episode seeds increment independently and remain in exported trace provenance", () => {
  const summaries = runHeadlessNpcSimulation({
    episodes: 3,
    gameDays: 1,
    startingSeed: 9_000,
    actorSeeds: smallScenario(),
  });
  assert.deepEqual(summaries.map((summary) => summary.worldSeed), [9_000, 9_001, 9_002]);
  assert.deepEqual(summaries.map((summary) => summary.episodeIndex), [0, 1, 2]);
});

test("runner rejects unsafe horizons, seeds and duplicate actor identities", () => {
  assert.throws(() => runHeadlessNpcSimulation({ episodes: 0 }), /episodes must be/);
  assert.throws(() => runHeadlessNpcSimulation({ gameDays: 366 }), /gameDays must be/);
  assert.throws(() => runHeadlessNpcSimulation({ episodes: 11, gameDays: 365 }), /combined simulation horizon/);
  assert.throws(() => runHeadlessNpcSimulation({ startingSeed: 0xffff_ffff, episodes: 2 }), /unsigned 32-bit/);
  const duplicate = smallScenario();
  duplicate.push({ ...duplicate[0], name: "Duplicate identity" });
  assert.throws(() => runHeadlessNpcSimulation({ actorSeeds: duplicate }), /Duplicate simulation actor ID/);
});

test("trace export captures episode decisions beyond the reducer's 512-row rolling buffer", () => {
  const actors: LivingActorSeed[] = [];
  for (let index = 0; index < 130; index += 1) {
    actors.push({
      id: "dataset-predator-" + index.toString().padStart(3, "0"),
      name: "Dataset Predator " + index,
      kind: "monster",
      homeLocationId: "forest",
      locationId: "forest",
      present: true,
      behavior: { ...behavior, aggression: 82, hungerDrive: 75 },
      health: 100,
      maxHealth: 100,
      decisionIntervalMinutes: 30,
    });
    actors.push({
      id: "dataset-resident-" + index.toString().padStart(3, "0"),
      name: "Dataset Resident " + index,
      kind: "npc",
      homeLocationId: "forest",
      locationId: "forest",
      present: true,
      schedule: { morning: "forest", afternoon: "forest", evening: "forest", night: "forest" },
      behavior: { ...behavior, aggression: 0 },
      health: 100,
      maxHealth: 100,
      decisionIntervalMinutes: 60,
    });
  }

  let exportedTraceCount = 0;
  const [summary] = runHeadlessNpcSimulation({
    episodes: 1,
    gameDays: 1,
    startingSeed: 42,
    actorSeeds: actors,
    onTrace: () => { exportedTraceCount += 1; },
  });

  assert.ok(exportedTraceCount > 512, "the runner must stream traces before old rows leave the world buffer");
  assert.equal(summary.decisionTraceCount, exportedTraceCount);
  assert.equal(summary.traceBufferSizeAtEnd, 512);
});

test("JSONL dataset rows keep only actor-local policy provenance", () => {
  const { traces } = collect(7_777);
  assert.ok(traces.length > 0);
  for (const record of traces) {
    assert.equal(record.schemaVersion, "atom-npc-decision-v1");
    assert.equal(record.trace.actorId, "test-predator");
    assert.equal(record.trace.observationFingerprint.startsWith("fnv1a32-"), true);
    assert.deepEqual(record.trace.knownFactIds, []);
    assert.deepEqual(record.trace.candidateActionIds, [
      "attack:test-resident",
      "avoid:test-resident",
    ]);
  }
});
