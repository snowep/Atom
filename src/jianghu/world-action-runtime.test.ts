import assert from "node:assert/strict";
import test from "node:test";
import { action, fresh, startCombat } from "./engine";
import { applyWorldAction } from "./world-action-runtime";

test("accepted actions advance persistent world state without mutating the previous save", () => {
  const previous = fresh("Runtime Tester");
  const previousWorld = JSON.stringify(previous.livingWorld);
  const result = action(previous, { type: "rest" });
  const next = applyWorldAction(previous, result.save, previous.livingWorld.lastRealTimeMs + 1000);

  assert.equal(JSON.stringify(previous.livingWorld), previousWorld);
  assert.equal(next.livingWorld.worldMinute, (next.day - 1) * 1440 + next.hour * 60 + next.minute);
  assert.ok(next.livingWorld.worldMinute >= previous.livingWorld.worldMinute);
});

test("starting combat activates the persistent-world encounter clock", () => {
  const previous = fresh("Combat Runtime Tester");
  const encounter = startCombat(previous, "Bamboo Bandit");
  const next = applyWorldAction(previous, encounter.save, previous.livingWorld.lastRealTimeMs + 1000);

  assert.equal(next.combat?.enemy, "Bamboo Bandit");
  assert.equal(next.livingWorld.combat?.active, true);
  assert.ok(next.livingWorld.combat?.nextIdleDamageAtMs);
});
