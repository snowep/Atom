import test from "node:test";
import assert from "node:assert/strict";
import { buildNpcMemoryContext, detectPlayerPromise, type NpcMemoryEvent } from "./npc-memory";

const event = (overrides: Partial<NpcMemoryEvent> = {}): NpcMemoryEvent => ({
  id: "m1", npcId: "herbalist", kind: "conversation", scope: "personally-witnessed",
  day: 2, place: "village", summary: "The player asked about herbs.",
  playerText: "Can you help me?", npcText: "I can explain the basics.",
  trustDelta: 2, affinityDelta: 1, sourceEventId: "s1", createdAt: 100,
  ...overrides,
});

test("detects explicit player commitments but not ordinary intent", () => {
  assert.equal(detectPlayerPromise("I promise I will bring the herbs tomorrow."), "I promise I will bring the herbs tomorrow.");
  assert.equal(detectPlayerPromise("I might bring herbs tomorrow."), null);
  assert.equal(detectPlayerPromise(""), null);
});

test("builds memory from personally witnessed and directly disclosed events only", () => {
  const context = buildNpcMemoryContext([
    event(),
    event({ id: "m2", kind: "promise-made", playerText: "I swear I will return.", promiseStatus: "open", trustDelta: 0, affinityDelta: 0, sourceEventId: "s2", createdAt: 200 }),
    event({ id: "m3", kind: "witnessed-event", scope: "public-rumour", trustDelta: 0, affinityDelta: 0, summary: "A rumour about the mine.", sourceEventId: "s3", createdAt: 300 }),
  ]);
  assert.equal(context.witnessedEvents.length, 2);
  assert.equal(context.promises.length, 1);
  assert.equal(context.promises[0].status, "open");
  assert.equal(context.relationship.trustDelta, 2);
  assert.equal(context.relationship.interactionCount, 1);
  assert.ok(context.knowledgeBoundaries.some((rule) => rule.includes("outside your presence")));
});

test("promise commitments are not silently treated as fulfilled", () => {
  const context = buildNpcMemoryContext([
    event({ kind: "promise-made", playerText: "I will return the medicine.", promiseStatus: "open" }),
  ]);
  assert.equal(context.promises[0].status, "open");
});
