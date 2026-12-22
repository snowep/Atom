import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "./engine";
import { getFactionActionsForPlace, resolveFactionAction } from "./faction-governance";

test("local faction actions are limited to authored locations", () => {
  assert.deepEqual(getFactionActionsForPlace("village").map((item) => item.id), ["relief", "mediate"]);
  assert.deepEqual(getFactionActionsForPlace("forest").map((item) => item.id), ["patrol"]);
  assert.deepEqual(getFactionActionsForPlace("sect").map((item) => item.id), ["petition"]);
  assert.deepEqual(getFactionActionsForPlace("shrine"), []);
});

test("community relief spends coins and improves local territory and faction standing", () => {
  const save = fresh("Relief Tester");
  const result = resolveFactionAction(save, "relief");
  assert.equal(result.ok, true);
  assert.equal(result.success, true);
  assert.equal(result.save.coins, save.coins - 12);
  assert.equal(result.save.territories.village.pressure, save.territories.village.pressure - 8);
  assert.equal(result.save.territories.village.stability, 100 - result.save.territories.village.pressure);
  assert.equal(result.save.factionStanding.willowbank, save.factionStanding.willowbank + 3);
  assert.ok(result.save.journal.some((entry) => entry.title === "Community relief organized"));
  assert.ok(result.save.worldEvents.some((entry) => entry.id === "local-affairs-1-village-relief"));
});

test("a local action cannot be repeated in the same place and day", () => {
  const save = fresh("Daily Limit Tester");
  const first = resolveFactionAction(save, "relief");
  const second = resolveFactionAction(first.save, "relief");
  assert.equal(first.ok, true);
  assert.equal(second.ok, false);
  assert.equal(second.save, first.save);
  assert.equal(second.save.coins, first.save.coins);
});

test("mediation is deterministic, spends its cost and records the skill roll", () => {
  const save = { ...fresh("Mediation Tester"), stamina: 80 };
  const first = resolveFactionAction(save, "mediate");
  const second = resolveFactionAction(save, "mediate");
  assert.deepEqual(first, second);
  assert.equal(first.ok, true);
  assert.ok(first.roll);
  assert.equal(first.save.stamina, save.stamina - 8);
  assert.equal(first.save.flags.includes("faction-action:1:village:mediate"), true);
  assert.equal(first.save.territories.village.pressure, first.success
    ? Math.max(0, save.territories.village.pressure - 5)
    : save.territories.village.pressure);
});

test("patrol checks survival before reducing road pressure", () => {
  const save = { ...fresh("Patrol Tester"), place: "forest" as const, stamina: 80, perception: 20 };
  const result = resolveFactionAction(save, "patrol");
  assert.equal(result.ok, true);
  assert.ok(result.roll);
  assert.equal(result.save.stamina, save.stamina - 12);
  assert.equal(result.save.territories.forest.pressure, result.success
    ? Math.max(0, save.territories.forest.pressure - 10)
    : save.territories.forest.pressure);
});

test("invalid location, insufficient resources and repeated actions do not consume resources or dice", () => {
  const elsewhere = { ...fresh("Elsewhere"), place: "shrine" as const };
  assert.equal(resolveFactionAction(elsewhere, "patrol").save, elsewhere);
  const poor = { ...fresh("Poor Relief"), coins: 0 };
  const failed = resolveFactionAction(poor, "relief");
  assert.equal(failed.ok, false);
  assert.equal(failed.save, poor);
  const exhausted = { ...fresh("Exhausted"), stamina: 0 };
  const noPatrol = resolveFactionAction({ ...exhausted, place: "forest" }, "patrol");
  assert.equal(noPatrol.ok, false);
  assert.equal(noPatrol.save.seed, exhausted.seed);
});
