import assert from "node:assert/strict";
import test from "node:test";
import { fresh, action } from "./engine";
import { isFaithfulNpcDialogueRewrite } from "./npc-dialogue-guard";
import { getNpcIntentTrainingStats, predictNpcIntent } from "./npc-intent-network";
import {
  composeNpcFreeReply,
  getNpcReplySuggestions,
  interpretNpcReply,
  NPC_REPLY_MAX_LENGTH,
} from "./npc-reply-composer";

test("first-meeting prompts are broad and do not reveal local opportunities", () => {
  const suggestions = getNpcReplySuggestions(fresh(), "herbalist");
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.some((item) => item.message === "Introduce yourself"));
  assert.ok(suggestions.some((item) => item.message === "Ask about life around here"));
  assert.ok(!suggestions.some((item) => /herb|gather|quest|help/i.test(item.message)));
});

test("local knowledge hints appear after the player has discovered the NPC identity", () => {
  const save = fresh();
  save.flags.push("npc-name-known:herbalist", "npc-occupation-known:herbalist");
  const suggestions = getNpcReplySuggestions(save, "herbalist");
  assert.ok(suggestions.some((item) => item.message === "Ask what grows along the nearby paths"));
  assert.ok(!suggestions.some((item) => /help you gather|herb gathering|quest/i.test(item.message)));
});

test("several ordinary conversation turns can unlock subtle local hints", () => {
  const suggestions = getNpcReplySuggestions(fresh(), "herbalist", "", undefined, "", 3);
  assert.ok(suggestions.some((item) => item.message === "Ask what grows along the nearby paths"));
  assert.ok(!suggestions.some((item) => /quest|reward|help you gather/i.test(item.message)));
});

test("familiar follow-up hints respond to the conversation topic", () => {
  const save = fresh();
  save.flags.push("npc-name-known:herbalist", "npc-occupation-known:herbalist");
  const suggestions = getNpcReplySuggestions(save, "herbalist", "", undefined, "I know the plants that grow near the damp bamboo paths.");
  assert.equal(suggestions[0].message, "Ask where those plants are usually found");
  assert.ok(suggestions.length <= 3);
});

test("common typed questions still resolve to authored dialogue topics", () => {
  const save = fresh();
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Do you have any paid work for me?"), { status: "matched", choiceId: "work" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Have you heard any recent rumours?"), { status: "matched", choiceId: "rumour" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Which sect do you serve?"), { status: "matched", choiceId: "faction" });
});

test("questions about Lin's whereabouts resolve to the grandmother's authored campaign clue", () => {
  assert.deepEqual(interpretNpcReply(fresh(), "grandmother", "Where did Lin go?"), { status: "matched", choiceId: "rumour" });
});

test("ambiguous messages remain ordinary conversation rather than being rejected", () => {
  const save = fresh();
  const result = interpretNpcReply(save, "herbalist", "Tell me about the history of your sect.");
  assert.equal(result.status, "ambiguous");
  assert.ok(composeNpcFreeReply(save, "herbalist", "Tell me about the history of your sect.").text.length > 0);
});

test("unclassified free text receives an in-world response without mutating game state", () => {
  const save = fresh();
  const before = JSON.stringify(save);
  const message = "I travelled here because I want to understand how people live in this region.";
  assert.equal(interpretNpcReply(save, "herbalist", message).status, "unmatched");
  const reply = composeNpcFreeReply(save, "herbalist", message);
  assert.match(reply.text, /listens without interrupting|I see/i);
  assert.equal(JSON.stringify(save), before);
});

test("named-person questions use the speaking NPC's established knowledge", () => {
  const save = fresh("D");
  const grandmotherReply = composeNpcFreeReply(save, "grandmother", "do you know someone name lin zhaoyu?");
  assert.match(grandmotherReply.text, /Lin Zhaoyu/i);
  assert.match(grandmotherReply.text, /my grandson/i);
  assert.match(grandmotherReply.text, /Why do you ask/i);

  const herbalistReply = composeNpcFreeReply(save, "herbalist", "Do you know Lin Zhaoyu?");
  assert.match(herbalistReply.text, /Lin Zhaoyu/i);
  assert.match(herbalistReply.text, /my apprentice/i);
});

test("AI dialogue rewrites cannot switch narration into first person or drop named facts", () => {
  assert.equal(
    isFaithfulNpcDialogueRewrite("I listen, then nod. “I see.”", "The person listens. “Lin Zhaoyu is my grandson.”"),
    false,
  );
  assert.equal(
    isFaithfulNpcDialogueRewrite("He listens, then nods. “I know him.”", "The person listens. “Lin Zhaoyu is my grandson.”"),
    false,
  );
  assert.equal(
    isFaithfulNpcDialogueRewrite("“Lin Zhaoyu? He is my grandson.”", "“Lin Zhaoyu? Of course. He is my grandson.”"),
    true,
  );
  assert.equal(
    isFaithfulNpcDialogueRewrite("“Of course. He is my grandson.”", "“Lin Zhaoyu? Of course. He is my grandson.”"),
    false,
  );
});

test("ordinary questions can be answered from public place and local-resource knowledge", () => {
  const save = fresh();
  assert.match(composeNpcFreeReply(save, "herbalist", "What kind of place is this?").text, /Northern Song capital/i);
  assert.match(composeNpcFreeReply(save, "herbalist", "What plants grow nearby?").text, /useful plants/i);
});

test("the three first-meeting prompts receive natural in-world responses", () => {
  const save = fresh("Wanderer");
  assert.match(composeNpcFreeReply(save, "herbalist", "Introduce yourself").text, /Wanderer/);
  assert.match(composeNpcFreeReply(save, "herbalist", "Ask about life around here").text, /Life in Kaifeng/i);
  assert.match(composeNpcFreeReply(save, "herbalist", "Ask how their day is going").text, /Busy enough|better for having/i);
});

test("personal disclosure remains relationship-gated", () => {
  const result = interpretNpcReply(fresh(), "herbalist", "Would you tell me about your past?");
  assert.equal(result.status, "locked");
  if (result.status === "locked") assert.match(result.message, /not a story/i);
});

test("empty and overlong messages are rejected safely", () => {
  assert.equal(interpretNpcReply(fresh(), "herbalist", "   ").status, "invalid");
  assert.equal(interpretNpcReply(fresh(), "herbalist", "x".repeat(NPC_REPLY_MAX_LENGTH + 1)).status, "invalid");
});

test("NPC conversation is unavailable when the person is not present", () => {
  const save = action(fresh(), { type: "travel", place: "forest" }).save;
  assert.equal(interpretNpcReply(save, "herbalist", "Do you have any work?").status, "invalid");
});

test("the local NPC intent network is trained with backpropagation and remains offline", () => {
  const stats = getNpcIntentTrainingStats();
  assert.equal(stats.localOnly, true);
  assert.equal(stats.algorithm, "two-layer tanh MLP with softmax cross-entropy, batch backpropagation and Adam optimization");
  assert.equal(stats.epochs, 120);
  assert.ok(stats.examples >= 90);
  assert.ok(Number.isFinite(stats.finalTrainingLoss));
  assert.ok(stats.finalTrainingLoss < 0.2);
});

test("the trained NPC intent network classifies paraphrased dialogue topics", () => {
  assert.equal(predictNpcIntent("Could you point me toward any work I might do?")?.intent, "work");
  assert.equal(predictNpcIntent("Has anything strange happened on the roads lately?")?.intent, "rumour");
  assert.equal(predictNpcIntent("Which organization do you belong to?")?.intent, "faction");
  assert.equal(predictNpcIntent("Tell me what happened in the old days.")?.intent, "history");
  assert.equal(predictNpcIntent("I travelled a long way to see how people live in this village."), null);
});
