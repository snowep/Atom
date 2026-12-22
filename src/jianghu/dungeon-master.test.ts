import assert from "node:assert/strict";
import test from "node:test";
import { begin, fresh } from "./engine";
import { buildDungeonMasterScene } from "./dungeon-master";
import { resolveNpcConversationChoice } from "./milestone-systems";

test("the first scene narrates the character, arrival, location and present NPCs", () => {
  const scene = buildDungeonMasterScene(fresh("DM Scene Tester"));
  assert.equal(scene.location, "village");
  assert.equal(scene.campaignStarted, false);
  assert.match(scene.sceneText, /You are DM Scene Tester/);
  assert.match(scene.sceneText, /arrive at Willowbank Village/);
  assert.ok(scene.visibleNpcs.some((npc) => npc.id === "herbalist"));
  assert.ok(scene.visibleNpcs.some((npc) => npc.id === "grandmother"));
  assert.ok(!scene.visibleNpcs.some((npc) => npc.id === "lin"));
  assert.equal(scene.objectiveTitle, "Rescue Lin Zhaoyu and bring him home");
  assert.equal(scene.objectiveSteps.length, 4);
});

test("the active campaign scene and objective are derived from persistent story progress", () => {
  const save = begin(fresh(), "herbalist").save;
  const scene = buildDungeonMasterScene(save);
  assert.equal(scene.campaignStarted, true);
  assert.equal(scene.campaignCompleted, false);
  assert.equal(scene.sceneTitle, "An Empty Herbal Stall");
  assert.match(scene.sceneText, /Lin Zhaoyu/);
  assert.equal(scene.objectiveSteps[0].current, true);
});

test("Lin Yueqin's dialogue advances the same persistent campaign and memory", () => {
  const started = begin(fresh(), "herbalist").save;
  const answer = resolveNpcConversationChoice(started, "grandmother", "rumour");
  assert.equal(answer.result.ok, true);
  assert.equal(answer.save.progress.herbalist, "trail");
  assert.ok(answer.save.flags.includes("heard-grandmother"));
  assert.ok(answer.save.flags.includes("heard-woodcutter"));
  assert.ok(answer.save.npcStates.grandmother.memories.includes("story:herbalist:ask"));
  assert.ok(answer.save.journal.some((entry) => entry.title === "Lin's Last Route"));
  assert.match(answer.result.text, /Ruined Moon Shrine/);
});

test("defeating the boss updates the objective and gives the player an escort-home scene", () => {
  const save = {
    ...fresh(),
    place: "shrine" as const,
    progress: { ...fresh().progress, herbalist: "ending-safe" },
    flags: ["boar-king-defeated", "lin-rescued"],
  };
  const scene = buildDungeonMasterScene(save);
  assert.equal(scene.objectiveSteps[2].complete, true);
  assert.equal(scene.objectiveSteps[3].complete, false);
  assert.match(scene.sceneText, /escort him back to Willowbank/i);
});

test("completed campaign records all objective steps and uses the completed narrative", () => {
  const base = fresh();
  const scene = buildDungeonMasterScene({
    ...base,
    completed: [...base.completed, "herbalist"],
    flags: [...base.flags, "boar-king-defeated", "lin-rescued"],
  });
  assert.equal(scene.campaignCompleted, true);
  assert.equal(scene.objectiveProgress, 4);
  assert.ok(scene.objectiveSteps.every((step) => step.complete));
  assert.match(scene.sceneText, /Lin Zhaoyu is home/);
});


test("Lin's death creates a permanent loss scene instead of a retryable boss objective", () => {
  const base = begin(fresh(), "herbalist").save;
  const world = structuredClone(base.livingWorld);
  world.npcStatus.lin = "dead";
  world.actors.lin && (world.actors.lin.status = "dead");
  const scene = buildDungeonMasterScene({
    ...base,
    progress: { ...base.progress, herbalist: "loss" },
    livingWorld: world,
  });
  assert.equal(scene.sceneTitle, "The Red Thread Cut Short");
  assert.match(scene.sceneText, /died before the rescue/i);
});

test("saving Lin through the drainage passage completes the safe-route objective without killing the Boar King", () => {
  const base = fresh();
  const scene = buildDungeonMasterScene({
    ...base,
    progress: { ...base.progress, herbalist: "ending-safe" },
    flags: [...base.flags, "lin-rescued", "boar-evaded"],
  });
  assert.equal(scene.objectiveSteps[2].complete, true);
  assert.match(scene.sceneText, /remains alive/i);
});
