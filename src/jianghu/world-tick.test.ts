import test from "node:test";
import assert from "node:assert/strict";
import { fresh } from "@/jianghu/engine";
import { advanceLivingWorldTick } from "@/jianghu/world-tick";

test("initializes the persisted world clock from the character save", () => {
  const save = fresh();
  const advanced = advanceLivingWorldTick(save, 1_000);
  assert.equal(advanced.livingWorld.lastRealTimeMs, 1_000);
  assert.equal(advanced.livingWorld.worldMinute, (save.day - 1) * 1440 + save.hour * 60 + save.minute);
  assert.equal(advanced.livingWorld.playerHealth, save.health);
});

test("advances world time from the wall clock without mutating the input save", () => {
  const save = fresh();
  const initialized = {
    ...save,
    livingWorld: { ...save.livingWorld, lastRealTimeMs: 1_000 },
  };
  const advanced = advanceLivingWorldTick(initialized, 61_000);
  assert.equal(advanced.livingWorld.lastRealTimeMs, 61_000);
  assert.equal(initialized.livingWorld.lastRealTimeMs, 1_000);
});
