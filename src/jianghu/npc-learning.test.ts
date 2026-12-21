import assert from "node:assert/strict";
import test from "node:test";
import { applyNpcExperience, createNpcLearningState, restoreNpcLearningState, transmitNpcKnowledge } from "./npc-learning";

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
  const receiver = transmitNpcKnowledge(createNpcLearningState(), sender, "moon-herb", "npc-mei", 3);
  assert.equal(receiver.knowledge[0]?.confidence, 63);
  assert.equal(receiver.knowledge[0]?.source, "npc");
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
