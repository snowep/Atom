import assert from "node:assert/strict";
import test from "node:test";
import { projectSuccessorQuest, completeSuccessorQuest } from "./succession-quests";
import type { SuccessionQuestAvailableEvent } from "./character-lifecycle";

const event: SuccessionQuestAvailableEvent = {
  id: "succession-available:old-saint:sword-saint:1000",
  kind: "legendary-successor-quest.available",
  sourceCharacterId: "old-saint",
  legendaryClassId: "sword-saint",
  questId: "successor:sword-saint:old-saint",
  rewardId: "descendant-of:sword-saint",
  availableAtGameMinute: 1000,
};

test("natural death event immediately materializes a visible successor quest", () => {
  const result = projectSuccessorQuest([], event);
  assert.equal(result.added, true);
  assert.equal(result.quests.length, 1);
  assert.equal(result.quests[0].status, "available");
  assert.equal(result.quests[0].title, "The Legacy of the Sword Saint");
  assert.equal(result.quests[0].availableAtGameMinute, 1000);
  assert.equal(result.quests[0].rewardId, "descendant-of:sword-saint");
});

test("replayed world events do not duplicate successor quests", () => {
  const first = projectSuccessorQuest([], event);
  const second = projectSuccessorQuest(first.quests, event);
  assert.equal(second.added, false);
  assert.equal(second.quests.length, 1);
});

test("quest completion grants descendant identity but not the unique class title", () => {
  const available = projectSuccessorQuest([], event).quests;
  const completed = completeSuccessorQuest(available, event.questId);
  assert.equal(completed.quests[0].status, "completed");
  assert.equal(completed.rewardId, "descendant-of:sword-saint");
  assert.equal(completed.quests[0].legendaryClassId, "sword-saint");
});

test("unknown and already completed quests cannot grant rewards", () => {
  assert.equal(completeSuccessorQuest([], "missing").rewardId, null);
  const available = projectSuccessorQuest([], event).quests;
  const completed = completeSuccessorQuest(available, event.questId);
  assert.equal(completeSuccessorQuest(completed.quests, event.questId).rewardId, null);
});
