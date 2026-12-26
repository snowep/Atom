import assert from "node:assert/strict";
import test from "node:test";
import { begin, fresh, action } from "./engine";
import { resolveNpcConversationChoice } from "./milestone-systems";
import { isFaithfulNpcDialogueRewrite } from "./npc-dialogue-guard";
import { buildNpcMemoryContext, type NpcMemoryEvent } from "./npc-memory";
import { getNpcIntentTrainingStats, predictNpcIntent } from "./npc-intent-network";
import {
  composeNpcFreeReply,
  getNpcReplySuggestions,
  interpretNpcReply,
  NPC_REPLY_MAX_LENGTH,
} from "./npc-reply-composer";


test("cold-start intent prediction stays within the first-message budget", () => {
  const startedAt = performance.now();
  const prediction = predictNpcIntent("I owe you an apology for speaking harshly.");
  const elapsedMs = performance.now() - startedAt;
  assert.equal(prediction?.intent, "apology");
  assert.ok(elapsedMs < 3000, "cold-start prediction should complete within three seconds");
});


test("first-meeting prompts are broad and do not reveal local opportunities", () => {
  const suggestions = getNpcReplySuggestions(fresh(), "herbalist");
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.some((item) => item.message === "Introduce yourself"));
  assert.ok(suggestions.some((item) => item.message === "Ask about life around here"));
  assert.ok(!suggestions.some((item) => /herb|gather|quest|help/i.test(item.message)));
});

test("small talk stays on the free-conversation path and does not trigger gameplay choices", () => {
  const save = fresh("Wanderer");
  const before = JSON.stringify(save);
  for (const message of [
    "Ask about life around here",
    "How do people live around here?",
    "Ask how their day is going",
    "What plants grow nearby?",
    "What do you do?",
  ]) {
    assert.deepEqual(interpretNpcReply(save, "grandmother", message), { status: "unmatched", message: "Open conversation." }, message);
    assert.ok(composeNpcFreeReply(save, "grandmother", message).text.length > 0, message);
  }
  assert.equal(JSON.stringify(save), before);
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
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Are there any jobs nearby?"), { status: "matched", choiceId: "work" });
});

test("all social intent categories accept natural phrasing", () => {
  const save = fresh();
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Can I earn some coin here?"), { status: "matched", choiceId: "work" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Any recent rumours?"), { status: "matched", choiceId: "rumour" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Which order do you serve?"), { status: "matched", choiceId: "faction" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "How did this school begin?"), { status: "matched", choiceId: "history" });
  assert.equal(interpretNpcReply(save, "herbalist", "Could you tell me about your family?").status, "locked");
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Please consider helping me."), { status: "matched", choiceId: "persuade" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "You seem worried. Is something wrong?"), { status: "matched", choiceId: "insight" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Do not make me ask twice."), { status: "matched", choiceId: "intimidate" });
});

test("questions about Lin's whereabouts resolve to the grandmother's authored campaign clue", () => {
  assert.deepEqual(interpretNpcReply(fresh(), "grandmother", "Where did Lin go?"), { status: "matched", choiceId: "rumour" });
});

test("polite recent-event questions use authored rumour dialogue and advance the campaign clue", () => {
  const started = begin(fresh("Wanderer"), "herbalist");
  assert.equal(started.ok, true);
  const message = 'asking nicely "what happen here lately?"';
  const interpretation = interpretNpcReply(started.save, "grandmother", message);
  assert.deepEqual(interpretation, { status: "matched", choiceId: "rumour" });
  const composed = composeNpcFreeReply(started.save, "grandmother", message);
  assert.match(composed.text, /Lin took the lower bamboo path/i);
  assert.match(composed.text, /red thread/i);

  if (interpretation.status !== "matched") return;
  const resolution = resolveNpcConversationChoice(started.save, "grandmother", interpretation.choiceId);
  assert.match(resolution.result.text, /Lin took the lower bamboo path/i);
  assert.match(resolution.result.text, /red thread/i);
  assert.equal(resolution.save.progress.herbalist, "trail");
  assert.ok(resolution.save.flags.includes("heard-grandmother"));
});

test("recent-event phrasing covers common local paraphrases without confusing history", () => {
  const save = fresh("Wanderer");
  const recentQuestions = [
    "Anything happening in these parts?",
    "Have there been any incidents in the village?",
    "Could you tell me the latest news?",
    "What are people talking about these days?",
    "Is there trouble on the roads?",
    "What has changed since I was last here?",
    "What's been happening around here lately?",
    "Any recent events in Willowbank?",
    "What's the latest?",
    "What went on here?",
    "Has anything changed since I left?",
  ];
  for (const message of recentQuestions) {
    assert.deepEqual(interpretNpcReply(save, "grandmother", message), { status: "matched", choiceId: "rumour" }, message);
  }
  assert.deepEqual(interpretNpcReply(save, "grandmother", "What happened in the old days?"), { status: "matched", choiceId: "history" });
});

test("the free-reply composer answers a recent-event question from NPC knowledge", () => {
  const started = begin(fresh("Wanderer"), "herbalist");
  const reply = composeNpcFreeReply(started.save, "grandmother", "What happened here lately?");
  assert.match(reply.text, /Lin took the lower bamboo path/i);
  assert.match(reply.text, /red thread/i);
});

test("ambiguous messages remain ordinary conversation rather than being rejected", () => {
  const save = fresh();
  const result = interpretNpcReply(save, "herbalist", "Tell me about the history of your sect.");
  assert.equal(result.status, "ambiguous");
  assert.ok(composeNpcFreeReply(save, "herbalist", "Tell me about the history of your sect.").text.length > 0);
});

test("unclassified statements receive a natural acknowledgement without mutating game state", () => {
  const save = fresh();
  const before = JSON.stringify(save);
  const message = "I travelled here because I want to understand how people live in this region.";
  assert.equal(interpretNpcReply(save, "herbalist", message).status, "unmatched");
  const reply = composeNpcFreeReply(save, "herbalist", message);
  assert.match(reply.text, /I hear you|What would you like to know/i);
  assert.equal(JSON.stringify(save), before);
});

test("unknown and politely phrased questions are not answered as statements", () => {
  const reply = composeNpcFreeReply(fresh(), "herbalist", "Why do people travel through this area?");
  assert.match(reply.text, /Which person, place, or event do you mean/i);
  assert.doesNotMatch(reply.text, /What led you to think of it that way/i);

  const politeReply = composeNpcFreeReply(fresh(), "herbalist", "Could you tell me what this place is like");
  assert.match(politeReply.text, /Northern Song capital/i);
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

test("the three first-meeting prompts receive natural, character-specific responses", () => {
  const save = fresh("Wanderer");
  assert.match(composeNpcFreeReply(save, "herbalist", "Introduce yourself").text, /Wanderer/);
  assert.match(composeNpcFreeReply(save, "grandmother", "Ask about life around here").text, /riverside village/i);
  assert.match(composeNpcFreeReply(save, "grandmother", "Ask about life around here").text, /flood records/i);
  assert.match(composeNpcFreeReply(save, "grandmother", "Ask about life around here").text, /medicine line/i);
  assert.match(composeNpcFreeReply(save, "grandmother", "How do people live around here?").text, /quiet work/i);
  assert.match(composeNpcFreeReply(save, "herbalist", "What is daily life like?").text, /ordinary wounds and fevers/i);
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
  assert.ok(stats.examples >= 180);
  assert.equal(stats.inputFeatures, 256);
  assert.ok(Number.isFinite(stats.finalTrainingLoss));
  assert.ok(stats.finalTrainingLoss < 0.2);
});

test("the trained NPC intent network classifies paraphrased dialogue topics", () => {
  assert.equal(predictNpcIntent("Could you point me toward any work I might do?")?.intent, "work");
  assert.equal(predictNpcIntent("Has anything strange happened on the roads lately?")?.intent, "rumour");
  assert.equal(predictNpcIntent("Which organization do you belong to?")?.intent, "faction");
  assert.equal(predictNpcIntent("Tell me what happened in the old days.")?.intent, "history");
  assert.equal(predictNpcIntent("What's been happening around here lately?")?.intent, "rumour");
  assert.equal(predictNpcIntent("Could you tell me the latest news?")?.intent, "rumour");
  assert.equal(predictNpcIntent("Do you know of work nearby?")?.intent, "work");
  assert.equal(predictNpcIntent("I travelled a long way to see how people live in this village."), null);
});


test("apologies, farewells, statements and plant warnings are not misclassified", () => {
  const save = fresh("Wanderer");
  const apology = composeNpcFreeReply(save, "herbalist", "I'm sorry");
  assert.match(apology.text, /considers your apology/i);
  const farewell = composeNpcFreeReply(save, "herbalist", "Goodbye");
  assert.match(farewell.text, /road be safe|Until we meet again/i);
  const money = composeNpcFreeReply(save, "herbalist", "I have no money");
  assert.doesNotMatch(money.text, /acknowledges your answer/i);
  const warning = composeNpcFreeReply(save, "herbalist", "Don't eat that plant");
  assert.doesNotMatch(warning.text, /useful plants beyond|easiest ground for finding/i);
});

test("each contextual NPC suggestion ID receives its own follow-up answer", () => {
  const save = fresh();
  const plant = composeNpcFreeReply(save, "herbalist", "Ask where those plants are usually found", "plant-follow-up");
  const route = composeNpcFreeReply(save, "herbalist", "Ask them to explain the route", "route-follow-up");
  const work = composeNpcFreeReply(save, "herbalist", "Ask what needs attention first", "work-follow-up");
  assert.match(plant.text, /identify each leaf/i);
  assert.match(route.text, /landmark/i);
  assert.match(work.text, /gathering, carrying/i);
  assert.notEqual(plant.text, route.text);
  assert.notEqual(route.text, work.text);
});


test("everyday intent network recognizes unseen apologies, farewells and requests for help", () => {
  const startedAt = performance.now();
  const first = predictNpcIntent("I owe you an apology for speaking harshly.");
  const firstPredictionMs = performance.now() - startedAt;
  assert.equal(first?.intent, "apology");
  assert.ok(firstPredictionMs < 1500, "first prediction should finish promptly");
  assert.equal(predictNpcIntent("Our paths must part here; I will take my leave.")?.intent, "farewell");
  assert.equal(predictNpcIntent("I am lost and could use your guidance.")?.intent, "help");
  assert.equal(predictNpcIntent("You have my gratitude for your kindness.")?.intent, "gratitude");
  assert.equal(predictNpcIntent("I see your point and can accept that.")?.intent, "agreement");
  assert.equal(predictNpcIntent("I must respectfully disagree with that claim.")?.intent, "disagreement");
});

test("everyday neural intents remain free conversation and never become quest actions", () => {
  const save = fresh();
  for (const message of [
    "I owe you an apology for speaking harshly.",
    "Our paths must part here; I will take my leave.",
    "I am lost and could use your guidance.",
    "You have my gratitude for your kindness.",
  ]) {
    assert.deepEqual(interpretNpcReply(save, "herbalist", message), { status: "unmatched", message: "Open conversation." }, message);
    assert.ok(composeNpcFreeReply(save, "herbalist", message).text.length > 0);
  }
});


test("natural greetings stay on the authored free-conversation path", () => {
  for (const message of ["Hello there.", "Good morning to you.", "Well met."]) {
    assert.equal(interpretNpcReply(fresh(), "herbalist", message).status, "unmatched", message);
    assert.ok(composeNpcFreeReply(fresh(), "herbalist", message).text.length > 0);
  }
  assert.match(composeNpcFreeReply(fresh(), "herbalist", "Well met.").text, /If you are hurt|tell me what you have seen/i);
});

test("intent training exposes cold-start duration for regression monitoring", () => {
  const stats = getNpcIntentTrainingStats();
  assert.ok(Number.isFinite(stats.trainingDurationMs));
  assert.ok(stats.trainingDurationMs >= 0);
  assert.ok(stats.trainingDurationMs < 5_000, "local intent training should remain below five seconds");
});


test("memory questions remain free conversation and use the exact last persisted exchange", () => {
  const save = fresh("Memory Tester");
  const playerText = 'Please remember "the red lantern at dusk".';
  const npcText = 'I heard you say "the red lantern at dusk".';
  const memoryEvent: NpcMemoryEvent = {
    id: "memory-conversation-1",
    npcId: "herbalist",
    kind: "conversation",
    scope: "personally-witnessed",
    day: 3,
    place: "village",
    summary: "A remembered exchange.",
    playerText,
    npcText,
    sourceEventId: "memory-source-event-1",
    createdAt: 100,
  };
  const memory = buildNpcMemoryContext([memoryEvent]);

  for (const message of ["What did I tell you last time?", "Do you remember me?", "What do you remember about me?"]) {
    assert.deepEqual(interpretNpcReply(save, "herbalist", message), { status: "unmatched", message: "Open conversation." }, message);
    const reply = composeNpcFreeReply(save, "herbalist", message, undefined, memory);
    assert.match(reply.text, /the red lantern at dusk/i);
    assert.match(reply.text, /last exchange/i);
  }
});

test("NPC memory replies keep commitments open until a separate event resolves them", () => {
  const save = fresh("Promise Memory Tester");
  const promise: NpcMemoryEvent = {
    id: "promise-memory-1",
    npcId: "herbalist",
    kind: "promise-made",
    scope: "personally-witnessed",
    day: 3,
    place: "village",
    summary: "Open promise.",
    playerText: "I promise to return the medicine.",
    promiseStatus: "open",
    sourceEventId: "promise-source-event-1",
    createdAt: 100,
  };
  const memory = buildNpcMemoryContext([promise]);
  const reply = composeNpcFreeReply(save, "herbalist", "What did I promise?", undefined, memory);
  assert.match(reply.text, /return the medicine/i);
  assert.match(reply.text, /open commitment/i);
  assert.equal(memory.promises[0]?.status, "open");
});

test("work phrasing is not mistaken for history and social work questions stay conversational", () => {
  const save = fresh("Reply Matching Tester");
  assert.deepEqual(interpretNpcReply(save, "herbalist", "I started looking for work nearby."), { status: "matched", choiceId: "work" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "How did this school begin?"), { status: "matched", choiceId: "history" });
  assert.deepEqual(interpretNpcReply(save, "herbalist", "Do you enjoy your work?"), { status: "unmatched", message: "Open conversation." });
});

test("agreement shorthand only matches complete standalone replies", () => {
  const save = fresh("Agreement Boundary Tester");
  for (const message of ["yes", "no", "perhaps", "maybe", "I agree", "I understand", "that makes sense"]) {
    assert.deepEqual(interpretNpcReply(save, "herbalist", message), { status: "unmatched", message: "Open conversation." }, message);
    assert.match(composeNpcFreeReply(save, "herbalist", message).text, /acknowledges your answer/i);
  }

  for (const message of [
    "Yes, I understand your concern.",
    "No, because I have another question.",
    "Perhaps we should discuss the matter first.",
    "I agree that the road is dangerous.",
    "I understand what you mean, but I disagree.",
    "That makes sense given what happened.",
  ]) {
    assert.deepEqual(interpretNpcReply(save, "herbalist", message), { status: "unmatched", message: "Open conversation." }, message);
    assert.doesNotMatch(composeNpcFreeReply(save, "herbalist", message).text, /acknowledges your answer/i, message);
  }
});
