import assert from "node:assert/strict";
import test from "node:test";
import { applyNpcExperience, createNpcLearningState, restoreNpcLearningState, transmitNpcKnowledge } from "./npc-learning";
import { fresh, restore, shareNpcKnowledge, teachNpcKnowledge } from "./engine";

test("NPC traits develop gradually from repeated deterministic experiences", () => {
  let state = createNpcLearningState();
  state = applyNpcExperience(state, { id: "rescue-1", day: 1, kind: "event", outcome: "positive", intensity: 2, tags: ["rescued"] });
  assert.equal(state.traits.compassionate, undefined);
  state = applyNpcExperience(state, { id: "rescue-2", day: 2, kind: "event", outcome: "positive", intensity: 2, tags: ["rescued"] });
  assert.equal(state.traits.compassionate, 5);
  assert.equal(state.traits.loyal, 5);
});

test("duplicate experience IDs are idempotent", () => {
  const experience = { id: "betrayal-1", day: 1, kind: "event" as const, outcome: "negative" as const, intensity: 2, tags: ["betrayed"] };
  const once = applyNpcExperience(createNpcLearningState(), experience);
  assert.equal(applyNpcExperience(once, experience), once);
  assert.equal(once.traitEvidence.distrustful, 6);
});

test("NPCs learn behaviours after repeated exposure and unlock them as actions", () => {
  let state = createNpcLearningState();
  for (let day = 1; day <= 3; day += 1) {
    state = applyNpcExperience(state, { id: `observe-hunt-${day}`, day, kind: "observation", outcome: "neutral", intensity: 1, tags: ["observed"], behaviourId: "track-wildlife" });
  }
  assert.deepEqual(state.behaviours, ["track-wildlife"]);
  assert.equal(state.behaviourEvidence["track-wildlife"], 3);
});

test("NPC knowledge can be learned and transmitted with reduced confidence", () => {
  const sender = applyNpcExperience(createNpcLearningState(), {
    id: "discover-herb", day: 2, kind: "observation", outcome: "positive", intensity: 1, tags: ["studied"],
    knowledge: { id: "moon-herb", label: "Moon herb grows near shaded water", domain: "herbalism", confidence: 90, source: "environment" },
  });
  const receiver = transmitNpcKnowledge(createNpcLearningState(), sender, "moon-herb", "npc-mei", "npc-teacher", 3);
  assert.equal(receiver.knowledge[0]?.confidence, 63);
  assert.equal(receiver.knowledge[0]?.source, "npc");
  assert.equal(receiver.knowledge[0]?.sourceId, "npc-teacher");
  assert.equal(receiver.knowledge[0]?.learnedOnDay, 3);
});

test("legacy or malformed learning state restores safely", () => {
  assert.deepEqual(restoreNpcLearningState(), createNpcLearningState());
  const restored = restoreNpcLearningState({ traits: { brave: 140 }, behaviours: ["hunt", "hunt", ""], experienceIds: ["x", "x"] } as never);
  assert.equal(restored.traits.brave, 100);
  assert.deepEqual(restored.behaviours, ["hunt"]);
  assert.deepEqual(restored.experienceIds, ["x"]);
});

test("invalid experience data is rejected", () => {
  assert.throws(() => applyNpcExperience(createNpcLearningState(), { id: "", day: 1, kind: "event", outcome: "neutral", intensity: 1, tags: [] }), /stable ID/);
  assert.throws(() => applyNpcExperience(createNpcLearningState(), { id: "bad", day: -1, kind: "event", outcome: "neutral", intensity: 1, tags: [] }), /day/);
});

test("player teaching and NPC-to-NPC knowledge sharing persist with source provenance", () => {
  const taught = teachNpcKnowledge(fresh(), "herbalist", {
    id: "moon-herb-location",
    label: "Moon herb grows beside shaded water",
    domain: "herbalism",
    confidence: 95,
    source: "player",
    sourceId: "player",
  });
  assert.equal(taught.ok, true);
  const restored = restore(JSON.stringify(taught.save));
  assert.ok(restored);
  assert.equal(restored.npcStates.herbalist.learning.knowledge[0]?.id, "moon-herb-location");

  const shared = shareNpcKnowledge(restored, "herbalist", "grandmother", "moon-herb-location");
  assert.equal(shared.ok, true);
  const learned = shared.save.npcStates.grandmother.learning.knowledge[0];
  assert.equal(learned?.source, "npc");
  assert.equal(learned?.sourceId, "herbalist");
  assert.equal(learned?.confidence, 66);
});

test("NPC knowledge sharing requires both NPCs to be co-located", () => {
  const taught = teachNpcKnowledge(fresh(), "herbalist", {
    id: "herb-safety",
    label: "Wear gloves when handling thornroot",
    domain: "herbalism",
    confidence: 80,
    source: "player",
  });
  const save = { ...taught.save, hour: 14, place: "village" as const };
  const result = shareNpcKnowledge(save, "herbalist", "gatekeeper", "herb-safety");
  assert.equal(result.ok, false);
  assert.match(result.message, /same location/);
});
