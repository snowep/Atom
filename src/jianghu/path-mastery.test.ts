import assert from "node:assert/strict";
import test from "node:test";
import { advanceMastery, createMasteryProgress } from "./path-mastery";

const ranks = ["Novice", "Apprentice", "Adept", "Expert", "Master", "Grandmaster"];
const thresholds = [0, 100, 250, 500, 900, 1500];

test("class and profession mastery advances through authored rank thresholds", () => {
  const first = advanceMastery(createMasteryProgress(), 100, ranks, thresholds);
  assert.equal(first.currentRank, "Apprentice");
  assert.equal(first.ranksGained, 1);
  assert.equal(first.xpIntoRank, 0);
  assert.equal(first.xpForNextRank, 150);
  const next = advanceMastery(first.progress, 450, ranks, thresholds);
  assert.equal(next.currentRank, "Expert");
  assert.equal(next.ranksGained, 2);
  assert.equal(next.xpIntoRank, 50);
});

test("mastery can reach its final rank without changing rarity", () => {
  const result = advanceMastery(createMasteryProgress(), 1500, ranks, thresholds);
  assert.equal(result.currentRank, "Grandmaster");
  assert.equal(result.nextRank, null);
  assert.equal(result.xpForNextRank, null);
});

test("zero XP is a no-op and cannot lower an existing rank", () => {
  const current = { xp: 300, rankIndex: 2 };
  const result = advanceMastery(current, 0, ranks, thresholds);
  assert.deepEqual(result.progress, current);
  assert.equal(result.ranksGained, 0);
});

test("rank configuration and XP inputs are validated", () => {
  assert.throws(() => advanceMastery(createMasteryProgress(), 1, ["Novice"], [1]));
  assert.throws(() => advanceMastery(createMasteryProgress(), 1, ["Novice", "Adept"], [0, 0]));
  assert.throws(() => advanceMastery(createMasteryProgress(), -1, ranks, thresholds));
  assert.throws(() => advanceMastery({ xp: 20, rankIndex: 99 }, 1, ranks, thresholds));
});
