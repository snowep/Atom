import assert from "node:assert/strict";
import test from "node:test";
import {
  NPC_POLICY_VERSION,
  fingerprintNpcPolicyObservation,
  rankNpcPolicyActions,
  utilityNpcPolicy,
  type NpcPolicyObservation,
  type NpcPolicyCandidate,
  type NpcPolicyScorer,
} from "./npc-policy";

const observation = (overrides: Partial<NpcPolicyObservation> = {}): NpcPolicyObservation => ({
  actorId: "npc-herbalist",
  decisionIndex: 4,
  worldMinute: 720,
  role: "herbalist",
  traits: { compassionate: 70, ambitious: 10 },
  needs: { hunger: 85, fatigue: 20, fear: 5 },
  behavior: {
    aggression: 5, caution: 65, curiosity: 55, sociability: 75,
    territoriality: 10, fearfulness: 25, hungerDrive: 80, wanderlust: 20,
  },
  knownFactIds: ["herb-patch-known-to-herbalist"],
  goalIds: ["feed-household"],
  ...overrides,
});

const candidates: NpcPolicyCandidate[] = [
  { id: "rest-at-home", kind: "rest", features: { fatigueRelief: 90, danger: 0 } },
  { id: "forage-known-herbs", kind: "forage", targetId: "herb-patch-1", features: { hungerRelief: 80, goalProgress: 60, danger: 5 } },
  { id: "attack-stranger", kind: "attack", targetId: "traveller", features: { danger: 60 } },
];

test("baseline policy ranks legal actions deterministically and explains the decision", () => {
  const first = rankNpcPolicyActions(observation(), candidates);
  const second = rankNpcPolicyActions(observation(), candidates);
  assert.deepEqual(first, second);
  assert.equal(first.policyVersion, NPC_POLICY_VERSION);
  assert.equal(first.fallbackUsed, true);
  assert.equal(first.selectedActionId, "forage-known-herbs");
  assert.deepEqual(first.ranking.map((item) => item.actionId), ["forage-known-herbs", "rest-at-home", "attack-stranger"]);
  assert.ok(first.ranking[0].reasons.includes("goal progress"));
});

test("different actor needs and traits produce different preferences over identical legal actions", () => {
  const hungry = rankNpcPolicyActions(observation(), candidates);
  const restedAndFed = rankNpcPolicyActions(observation({
    traits: { cautious: 90, ambitious: 0 },
    needs: { hunger: 5, fatigue: 95, fear: 70 },
  }), candidates);
  assert.equal(hungry.selectedActionId, "forage-known-herbs");
  assert.equal(restedAndFed.selectedActionId, "rest-at-home");
});

test("external scorer may only score supplied legal actions", () => {
  const scorer: NpcPolicyScorer = {
    version: "test-model-1",
    scoreActions: () => ({ "attack-stranger": 999, "forage-known-herbs": 1, "rest-at-home": 2 }),
  };
  const decision = rankNpcPolicyActions(observation(), candidates, scorer);
  assert.equal(decision.selectedActionId, "attack-stranger");
  assert.equal(decision.policyVersion, "test-model-1");
  assert.equal(decision.fallbackUsed, false);
  assert.ok(decision.ranking.every((entry) => candidates.some((candidate) => candidate.id === entry.actionId)));
});

test("malformed model scores fall back as a whole to the deterministic baseline", () => {
  const malformed: NpcPolicyScorer = {
    version: "broken-model",
    scoreActions: () => ({ "forage-known-herbs": Number.NaN, "rest-at-home": 1, injected: 100 }),
  };
  const decision = rankNpcPolicyActions(observation(), candidates, malformed);
  assert.equal(decision.fallbackUsed, true);
  assert.equal(decision.policyVersion, NPC_POLICY_VERSION);
  assert.equal(decision.selectedActionId, rankNpcPolicyActions(observation(), candidates, utilityNpcPolicy).selectedActionId);
});

test("throwing model adapter falls back without breaking the simulation", () => {
  const broken: NpcPolicyScorer = { version: "throwing-model", scoreActions: () => { throw new Error("inference unavailable"); } };
  const decision = rankNpcPolicyActions(observation(), candidates, broken);
  assert.equal(decision.fallbackUsed, true);
  assert.equal(decision.selectedActionId, "forage-known-herbs");
});

test("ties are resolved by stable action ID, not input array order", () => {
  const tied: NpcPolicyScorer = {
    version: "tie-model",
    scoreActions: () => ({ "attack-stranger": 4, "forage-known-herbs": 4, "rest-at-home": 4 }),
  };
  const forward = rankNpcPolicyActions(observation(), candidates, tied);
  const reversed = rankNpcPolicyActions(observation(), [...candidates].reverse(), tied);
  assert.equal(forward.selectedActionId, "attack-stranger");
  assert.equal(forward.selectedActionId, reversed.selectedActionId);
  assert.deepEqual(forward.ranking.map((item) => item.actionId), reversed.ranking.map((item) => item.actionId));
});

test("invalid observations and duplicate or empty candidate IDs are rejected", () => {
  assert.throws(() => rankNpcPolicyActions(observation({ actorId: " " }), candidates), /actor ID/);
  assert.throws(() => rankNpcPolicyActions(observation(), []), /at least one legal/);
  assert.throws(() => rankNpcPolicyActions(observation(), [candidates[0], candidates[0]]), /unique/);
});


test("observation fingerprints ignore object insertion order and unordered fact/goal order", () => {
  const first = observation({
    traits: { compassionate: 70, ambitious: 10, cautious: 30 },
    knownFactIds: ["north-path-known", "herb-patch-known"],
    goalIds: ["feed-household", "protect-village"],
  });
  const reordered = observation({
    traits: { cautious: 30, ambitious: 10, compassionate: 70 },
    knownFactIds: ["herb-patch-known", "north-path-known"],
    goalIds: ["protect-village", "feed-household"],
  });
  assert.equal(fingerprintNpcPolicyObservation(first), fingerprintNpcPolicyObservation(reordered));
});

test("observation fingerprints change when actor-local knowledge changes", () => {
  const original = fingerprintNpcPolicyObservation(observation());
  const learned = fingerprintNpcPolicyObservation(observation({
    knownFactIds: ["herb-patch-known-to-herbalist", "danger-at-shrine"],
  }));
  assert.notEqual(original, learned);
});
