import assert from "node:assert/strict";
import test from "node:test";
import { begin, decide, fresh, stories } from "./engine";
import { resolveFreeActivity } from "./free-activities";
import { applyDialogueResult, auditNarrativeStories, npcDialogueLines, resolveNpcDialogue, validateNpcNarrativeRegistry } from "./narrative-registry";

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


test("every authored story starts when its prerequisites are met and every choice branch resolves", () => {
  const prerequisiteFlags = (story: (typeof stories)[number]) => {
    const flags = [...(story.requiresFlags ?? [])];
    if (story.requiresAnyFlags?.length) flags.push(story.requiresAnyFlags[0]);
    if (story.id === "willowbank-aftermath") flags.push("world-quest-branch:herbalist:willowbank-attacked");
    if (story.id === "herbalist") flags.push("boar-king-defeated", "boar-evaded");
    return [...new Set(flags)];
  };

  for (const story of stories) {
    const entry = fresh("Story entry audit");
    entry.place = story.place;
    entry.flags = [...new Set([...entry.flags, ...prerequisiteFlags(story)])];
    entry.completed = [...entry.completed, ...(story.requiresCompleted ?? [])];
    assert.equal(begin(entry, story.id).ok, true, "Story entry should be valid: " + story.id);

    for (const node of story.nodes) {
      for (const choice of node.choices) {
        const makeSave = (seed: number) => {
          const save = fresh("Story choice audit");
          save.place = node.requiredPlace ?? story.place;
          save.flags = [...new Set([...save.flags, ...prerequisiteFlags(story)])];
          save.completed = [...save.completed, ...(story.requiresCompleted ?? [])];
          save.progress = { ...save.progress, [story.id]: node.id };
          save.coins = 10_000;
          save.inventory.herb = 50;
          save.inventory.spiritGrass = 50;
          save.health = 100;
          save.stamina = 100;
          save.seed = seed;
          return save;
        };
        const assertDestination = (result: ReturnType<typeof decide>, next: string | null | undefined, label: string) => {
          assert.equal(result.ok, true, label + " should resolve");
          if (next) {
            assert.equal(result.save.progress[story.id], next, label + " should reach its authored next scene");
          } else {
            assert.equal(result.save.progress[story.id], undefined, label + " should close the active scene");
            assert.ok(result.save.completed.includes(story.id), label + " should complete the story");
          }
        };

        const label = story.id + "/" + node.id + "/" + choice.id;
        if (choice.check) {
          for (const expectedSuccess of [true, false]) {
            let resolved: ReturnType<typeof decide> | undefined;
            for (let seed = 1; seed <= 5000; seed += 1) {
              const candidate = decide(makeSave(seed), story.id, choice.id);
              if (candidate.ok && candidate.success === expectedSuccess) {
                resolved = candidate;
                break;
              }
            }
            assert.ok(resolved, label + " must have a deterministic " + (expectedSuccess ? "success" : "failure") + " sample");
            const outcome = expectedSuccess ? choice.check.success : choice.check.failure;
            assertDestination(resolved!, outcome.next, label + " (" + (expectedSuccess ? "success" : "failure") + ")");
          }
        } else {
          const result = decide(makeSave(739391), story.id, choice.id);
          assertDestination(result, choice.next, label);
        }
      }
    }
  }
});
