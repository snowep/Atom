import assert from "node:assert/strict";
import test from "node:test";
import { fresh, action } from "./engine";
import { getNpcReplySuggestions, interpretNpcReply, NPC_REPLY_MAX_LENGTH } from "./npc-reply-composer";

test("prepared NPC replies are plentiful but restricted to currently available topics", () => {
  const save = fresh();
  const suggestions = getNpcReplySuggestions(save, "herbalist");
  assert.ok(suggestions.length >= 12);
  assert.ok(suggestions.some((item) => item.choiceId === "work"));
  assert.ok(suggestions.some((item) => item.choiceId === "rumour"));
  assert.ok(!suggestions.some((item) => item.choiceId === "personal"));
});

test("prepared replies can be searched by category or message words", () => {
  const suggestions = getNpcReplySuggestions(fresh(), "herbalist", "who leads");
  assert.ok(suggestions.length > 0);
  assert.ok(suggestions.every((item) => item.message.toLowerCase().includes("who leads") || item.category.toLowerCase().includes("who leads")));
});

test("follow-up suggestions adapt to the NPC response rather than showing only generic topics", () => {
  const save = fresh();
  const suggestions = getNpcReplySuggestions(save, "herbalist", "", "rumour", "I heard a stranger was seen on the forest trail near the old shrine.");
  assert.ok(suggestions.some((item) => item.message === "Can you show me the place on the map?"));
  assert.ok(suggestions.some((item) => item.message === "Can you describe that person?"));
});
test("typed natural-language replies map to authored dialogue topics", () => {
  const save = fresh();
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Do you have any paid work for me?"), {
    status: "matched",
    choiceId: "work",
  });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Have you heard any rumours lately?"), {
    status: "matched",
    choiceId: "rumour",
  });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Which sect do you serve?"), {
    status: "matched",
    choiceId: "faction",
  });
});

test("questions about Lin's whereabouts map to the rumour topic", () => {
  const result = interpretNpcReply(fresh(), "grandmother", "Where did Lin go? Can you tell me his last route?");
  assert.deepEqual(result, { status: "matched", choiceId: "rumour" });
});

test("ambiguous typed replies do not silently choose the wrong topic", () => {
  const result = interpretNpcReply(fresh(), "herbalist", "Tell me the history of your sect.");
  assert.equal(result.status, "ambiguous");
  if (result.status === "ambiguous") {
    assert.ok(result.choiceIds.includes("history"));
    assert.ok(result.choiceIds.includes("faction"));
  }
});

test("unsupported text does not mutate the world or trigger a dialogue check", () => {
  const save = fresh();
  const before = JSON.stringify(save);
  const result = interpretNpcReply(save, "herbalist", "The purple moon tastes like iron.");
  assert.equal(result.status, "unmatched");
  assert.equal(JSON.stringify(save), before);
});

test("trust-gated personal topics remain locked for typed replies", () => {
  const result = interpretNpcReply(fresh(), "herbalist", "Would you tell me about your past?");
  assert.equal(result.status, "locked");
  if (result.status === "locked") assert.equal(result.choiceId, "personal");
});

test("empty and overlong messages are rejected", () => {
  assert.equal(interpretNpcReply(fresh(), "herbalist", "   ").status, "invalid");
  assert.equal(interpretNpcReply(fresh(), "herbalist", "x".repeat(NPC_REPLY_MAX_LENGTH + 1)).status, "invalid");
});

test("conversation replies are unavailable when the NPC is not present", () => {
  const save = action(fresh(), { type: "travel", place: "forest" }).save;
  const result = interpretNpcReply(save, "herbalist", "Do you have any work?");
  assert.equal(result.status, "invalid");
});
