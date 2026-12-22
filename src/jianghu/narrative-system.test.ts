import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "./engine";
import { resolveFreeActivity } from "./free-activities";
import { applyDialogueResult, auditNarrativeStories, getNpcReplySuggestions, interpretNpcReply, npcDialogueLines, resolveNpcDialogue, validateNpcNarrativeRegistry } from "./narrative-registry";

test("every runtime NPC has a complete narrative profile and valid story references", () => {
  assert.deepEqual(validateNpcNarrativeRegistry(), []);
});

test("NPC dialogue responds to authored relationship context without mutating the source save", () => {
  const save = fresh("Dialogue Test");
  const result = resolveNpcDialogue(save, "herbalist", { topic: "greeting", intent: "ask" });
  assert.equal(result.ok, true);
  assert.equal(save.relations.herbalist, undefined);
  const next = applyDialogueResult(save, "herbalist", result);
  assert.notEqual(next, save);
  assert.equal(next.npcStates.herbalist.lastInteractionDay, save.day);
  assert.equal(next.journal.length, save.journal.length + 1);
});


test("successful rumour dialogue records the NPC-specific story unlock flag", () => {
  const save = fresh("Rumour Unlock");
  save.place = "river-town";
  const result = resolveNpcDialogue(save, "caravan-scout", { topic: "rumour", intent: "ask" });
  assert.equal(result.ok, true);
  const next = applyDialogueResult(save, "caravan-scout", result, "rumour");
  assert.equal(next.flags.includes("heard-rumor:caravan-scout"), true);
  assert.equal(save.flags.includes("heard-rumor:caravan-scout"), false);
});

test("threatening a trusted NPC is rejected and recorded as hostile", () => {
  const save = fresh("Threat Test");
  save.relations.herbalist = 35;
  save.npcStates.herbalist.trust = 20;
  const result = resolveNpcDialogue(save, "herbalist", { topic: "threat", intent: "ask" });
  assert.equal(result.ok, false);
  assert.equal(result.tone, "hostile");
});

test("roadside reading is available without accepting a quest and is deterministic", () => {
  const save = fresh("Reader");
  const first = resolveFreeActivity(save, { type: "read", subject: "poem" });
  const second = resolveFreeActivity(save, { type: "read", subject: "poem" });
  assert.equal(first.ok, true);
  assert.equal(first.message, second.message);
  assert.equal(first.save.hour, second.save.hour);
  assert.equal(first.save.flags.includes("free-reading:village:poem"), true);
  assert.equal(first.save.completed.length, 0);
});

test("picking up objects uses the current location's loose-object table", () => {
  const save = fresh("Collector");
  const result = resolveFreeActivity(save, { type: "pick-up" });
  assert.equal(result.ok, true);
  assert.ok(result.save.coins > save.coins || Object.values(result.save.inventory).some((value, index) => value > Object.values(save.inventory)[index]));
  const sect = fresh("Sect Visitor");
  sect.place = "sect";
  const pickedUp = resolveFreeActivity(sect, { type: "pick-up" });
  assert.equal(pickedUp.ok, true);
  assert.ok(pickedUp.save.coins > sect.coins || Object.keys(sect.inventory).some((item) => pickedUp.save.inventory[item as keyof typeof sect.inventory] > sect.inventory[item as keyof typeof sect.inventory]));
});

test("wildlife interaction and hunting are independent of quest progression", () => {
  const save = fresh("Wanderer");
  save.place = "forest";
  const played = resolveFreeActivity(save, { type: "play-animal" });
  const hunted = resolveFreeActivity(save, { type: "hunt" });
  assert.equal(played.ok, true);
  assert.equal(hunted.ok, true);
  assert.equal(played.save.completed.length, 0);
  assert.equal(hunted.save.completed.length, 0);
  assert.ok(Object.keys(played.save.relations).some((key) => key.startsWith("animal:")));
  assert.ok(Object.keys(hunted.save.progress).some((key) => key.startsWith("hunting-attempts:")));
});

test("location and stamina constraints reject impossible free activities without partial mutation", () => {
  const save = fresh("Tired");
  save.place = "sect";
  save.stamina = 0;
  const result = resolveFreeActivity(save, { type: "hunt" });
  assert.equal(result.ok, false);
  assert.deepEqual(result.save, save);
});

test("camping advances the game clock and restores basic resources", () => {
  const save = fresh("Camper");
  save.health = 40;
  save.stamina = 20;
  save.qi = 10;
  const result = resolveFreeActivity(save, { type: "camp" });
  assert.equal(result.ok, true);
  assert.equal(result.save.health, 60);
  assert.equal(result.save.stamina, 55);
  assert.equal(result.save.qi, 20);
  assert.equal(result.timeSpentMinutes, 240);
});

test("all current authored stories pass structural continuity checks", () => {
  assert.deepEqual(auditNarrativeStories(), []);
});

test("every canonical NPC has distinct authored personal dialogue", () => {
  assert.equal(Object.keys(npcDialogueLines).length, 15);
  for (const [id, lines] of Object.entries(npcDialogueLines)) {
    assert.ok(lines.personal, `Missing personal dialogue for ${id}`);
  }
  assert.notEqual(npcDialogueLines.herbalist.personal, npcDialogueLines["black-veil-envoy"].personal);
});

test("personal NPC disclosures require an earned relationship", () => {
  const stranger = fresh("Stranger");
  stranger.place = "hidden-grove";
  stranger.flags.push("visited-nameless-ridge-at-dawn");
  const refused = resolveNpcDialogue(stranger, "mu-qing", { topic: "personal", intent: "ask" });
  assert.equal(refused.ok, false);
  stranger.relations["mu-qing"] = 12;
  const trusted = resolveNpcDialogue(stranger, "mu-qing", { topic: "personal", intent: "ask" });
  assert.equal(trusted.ok, true);
  assert.match(trusted.text, /Sword Saint/);
});


test("Missing Herbalist aftermath dialogue reflects treatment, rescue and Lin Zhaoyu's admission", () => {
  const treated = fresh("Aftermath Reader");
  treated.flags.push("lin-rescued", "treated-lin", "lin-told-truth");
  treated.relations.lin = 20;
  treated.relations.grandmother = 20;
  treated.relations.herbalist = 20;

  const lin = resolveNpcDialogue(treated, "lin", { topic: "personal", intent: "ask" });
  const grandmother = resolveNpcDialogue(treated, "grandmother", { topic: "personal", intent: "ask" });
  const mei = resolveNpcDialogue(treated, "herbalist", { topic: "personal", intent: "ask" });

  assert.equal(lin.ok, true);
  assert.match(lin.text, /wanted Mei Qinglan to trust me/);
  assert.match(grandmother.text, /treatment was careful/);
  assert.match(mei.text, /cleaned the wound and bound the ankle/);

  const untreated = fresh("Unfinished Treatment");
  untreated.flags.push("lin-rescued", "lin-treatment-failed", "lin-told-truth");
  untreated.relations.lin = 20;
  untreated.relations.grandmother = 20;
  untreated.relations.herbalist = 20;

  const injuredLin = resolveNpcDialogue(untreated, "lin", { topic: "personal", intent: "ask" });
  const concernedMei = resolveNpcDialogue(untreated, "herbalist", { topic: "personal", intent: "ask" });
  assert.match(injuredLin.text, /ankle still hurts/);
  assert.match(concernedMei.text, /could not settle the swelling/);
});

test("Missing Herbalist aftermath dialogue remains unavailable to NPCs who are not present", () => {
  const save = fresh("Out of Town");
  save.place = "market";
  save.flags.push("lin-rescued", "treated-lin");
  const result = resolveNpcDialogue(save, "lin", { topic: "personal", intent: "ask" });
  assert.equal(result.ok, false);
  assert.match(result.text, /not here at this time/);
});

test("NPC conversations offer context-sensitive, searchable prewritten replies", () => {
  const rumour = getNpcReplySuggestions("rumour");
  assert.ok(rumour.length >= 5);
  assert.ok(rumour.some((reply) => reply.id === "where"));
  assert.ok(getNpcReplySuggestions("rumour", "source").some((reply) => reply.id === "source"));
  assert.equal(getNpcReplySuggestions("rumour", "not-a-reply").length, 0);
  assert.ok(getNpcReplySuggestions("faction").some((reply) => reply.topic === "faction"));
});

test("typed NPC replies are matched to known topics and intents without AI", () => {
  assert.deepEqual(interpretNpcReply("Who told you this rumour?", "greeting"), { topic: "rumour", intent: "ask" });
  assert.deepEqual(interpretNpcReply("I can pay you in exchange for the ledger.", "greeting"), { topic: "trade", intent: "offer" });
  assert.deepEqual(interpretNpcReply("You are withholding the truth.", "greeting"), { topic: "greeting", intent: "accuse" });
  assert.deepEqual(interpretNpcReply("Tell me about your family.", "greeting"), { topic: "personal", intent: "ask" });
  assert.deepEqual(interpretNpcReply("I have a question.", "history"), { topic: "history", intent: "ask" });
});

test("NPC follow-up replies add a contextual response and preserve social consequences", () => {
  const save = fresh("Follow-up Tester");
  const playerReply = "Where was this last seen?";
  const context = { ...interpretNpcReply(playerReply, "rumour"), replyText: playerReply };
  const result = resolveNpcDialogue(save, "herbalist", context);
  assert.equal(result.ok, true);
  assert.match(result.text, /local herbs/);
  const next = applyDialogueResult(save, "herbalist", result, context.topic);
  assert.equal(next.journal.length, save.journal.length + 1);
  assert.equal(save.npcStates.herbalist.trust, 0);
  assert.equal(next.npcStates.herbalist.lastInteractionDay, save.day);
});

test("personal follow-ups remain relationship-gated", () => {
  const save = fresh("Private Conversation");
  const reply = "Tell me about your family.";
  const context = { ...interpretNpcReply(reply, "personal"), replyText: reply };
  const refused = resolveNpcDialogue(save, "herbalist", context);
  assert.equal(refused.ok, false);
  save.relations.herbalist = 12;
  const accepted = resolveNpcDialogue(save, "herbalist", context);
  assert.equal(accepted.ok, true);
  assert.match(accepted.text, /Mei Qinglan descends from the Mei family/);
});
