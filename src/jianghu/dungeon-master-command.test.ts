import assert from "node:assert/strict";
import test from "node:test";
import { action, begin, decide, fresh, startCombat } from "./engine";
import { parseDungeonMasterCommand } from "./dungeon-master-command";

test("look, map and begin-campaign phrases resolve to explicit DM intents", () => {
  const save = fresh();
  assert.deepEqual(parseDungeonMasterCommand(save, "look around"), { status: "matched", intent: { type: "look" } });
  assert.deepEqual(parseDungeonMasterCommand(save, "show map"), { status: "matched", intent: { type: "map" } });
  assert.deepEqual(parseDungeonMasterCommand(save, "begin the campaign"), { status: "matched", intent: { type: "begin-campaign" } });
});

test("the route parser accepts connected destinations and rejects impossible jumps", () => {
  const save = fresh();
  assert.deepEqual(parseDungeonMasterCommand(save, "travel to the bamboo forest"), {
    status: "matched",
    intent: { type: "travel", place: "forest" },
  });
  const shrine = parseDungeonMasterCommand(save, "go to the ruined moon shrine");
  assert.equal(shrine.status, "unmatched");
  if (shrine.status === "unmatched") assert.match(shrine.message, /not directly connected/i);
});

test("the route parser recognizes the historical Northern Song place names", () => {
  const save = fresh();
  assert.deepEqual(parseDungeonMasterCommand(save, "travel to Zhongmu County"), {
    status: "matched",
    intent: { type: "travel", place: "forest" },
  });
  assert.deepEqual(parseDungeonMasterCommand(save, "go to Damingfu"), {
    status: "matched",
    intent: { type: "travel", place: "market" },
  });
  const distant = parseDungeonMasterCommand(save, "travel to Longmen Grottoes");
  assert.equal(distant.status, "unmatched");
  if (distant.status === "unmatched") assert.match(distant.message, /not directly connected/i);
});

test("an unqualified question about missing Lin opens the present grandmother NPC", () => {
  const save = begin(fresh(), "herbalist").save;
  assert.deepEqual(parseDungeonMasterCommand(save, "Where did Lin go?"), {
    status: "matched",
    intent: { type: "talk", npcId: "grandmother", message: "Where did Lin go?" },
  });
});

test("the parser resolves a named NPC only when that NPC is present", () => {
  const save = begin(fresh(), "herbalist").save;
  const result = parseDungeonMasterCommand(save, "Ask Lin Yueqin where Lin was last seen");
  assert.equal(result.status, "matched");
  if (result.status === "matched") {
    assert.equal(result.intent.type, "talk");
    if (result.intent.type === "talk") {
      assert.equal(result.intent.npcId, "grandmother");
      assert.equal(result.intent.message, "Ask Lin Yueqin where Lin was last seen");
    }
  }

  const away = action(save, { type: "travel", place: "forest" }).save;
  const unavailable = parseDungeonMasterCommand(away, "Talk to Mei Qinglan");
  assert.equal(unavailable.status, "unavailable-npc");
  if (unavailable.status === "unavailable-npc") assert.equal(unavailable.npcId, "herbalist");
});

test("an unspecified conversation target is returned as ambiguous rather than guessed", () => {
  const result = parseDungeonMasterCommand(fresh(), "Talk to someone");
  assert.equal(result.status, "ambiguous-npc");
  if (result.status === "ambiguous-npc") {
    assert.ok(result.npcIds.includes("herbalist"));
    assert.ok(result.npcIds.includes("grandmother"));
  }
});

test("story instructions are interpreted using the current campaign stage", () => {
  let save = begin(fresh(), "herbalist").save;
  assert.deepEqual(parseDungeonMasterCommand(save, "search the forest"), {
    status: "matched",
    intent: { type: "story-choice", choiceId: "search" },
  });
  save = decide(save, "herbalist", "search").save;
  save = action(save, { type: "travel", place: "forest" }).save;
  assert.deepEqual(parseDungeonMasterCommand(save, "read the tracks carefully"), {
    status: "matched",
    intent: { type: "story-choice", choiceId: "careful" },
  });
});

test("combat language maps to the D20 action set without skipping initiative", () => {
  const save = startCombat(fresh(), "Wild Boar").save;
  assert.deepEqual(parseDungeonMasterCommand(save, "strike the beast"), {
    status: "matched",
    intent: { type: "combat", move: "attack" },
  });
  assert.deepEqual(parseDungeonMasterCommand(save, "brace and guard"), {
    status: "matched",
    intent: { type: "combat", move: "guard" },
  });
  assert.deepEqual(parseDungeonMasterCommand(save, "dodge to the side"), {
    status: "matched",
    intent: { type: "combat", move: "dodge" },
  });
  assert.deepEqual(parseDungeonMasterCommand(save, "advance and close the distance"), {
    status: "matched",
    intent: { type: "combat-move", direction: "toward" },
  });
});

test("unsupported language is rejected without producing a game action", () => {
  const result = parseDungeonMasterCommand(fresh(), "convince the moon to remember my childhood");
  assert.equal(result.status, "unmatched");
  if (result.status === "unmatched") assert.match(result.message, /cannot resolve/i);
});
