import test from "node:test";
import assert from "node:assert/strict";
import { fresh, startCombat } from "@/jianghu/engine";
import { advanceLivingWorldTick } from "@/jianghu/world-tick";
import { GAME_MINUTES_PER_YEAR, getCharacterAgeYears } from "@/jianghu/character-lifecycle";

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


test("life-stage transition is recorded once when the canonical world clock crosses age 30", () => {
  const base = fresh();
  const birthGameMinute = base.livingWorld.worldMinute - (30 * GAME_MINUTES_PER_YEAR - 2);
  const save = {
    ...base,
    birthGameMinute,
    lifeStage: "young-adult" as const,
    livingWorld: { ...base.livingWorld, lastRealTimeMs: 1_000 },
  };

  assert.equal(getCharacterAgeYears(birthGameMinute, save.livingWorld.worldMinute), 29);
  const advanced = advanceLivingWorldTick(save, 61_000);

  assert.equal(getCharacterAgeYears(birthGameMinute, advanced.livingWorld.worldMinute), 30);
  assert.equal(advanced.lifeStage, "adult");
  const entries = advanced.journal.filter((entry) => entry.id === "life-stage:" + birthGameMinute + ":30");
  assert.equal(entries.length, 1);
  assert.equal(entries[0]?.title, "Life stage · Adult");

  const repeated = advanceLivingWorldTick(advanced, 61_000);
  assert.equal(repeated.journal.filter((entry) => entry.id === entries[0]?.id).length, 1);
  assert.equal(repeated.lifeStage, "adult");
});


test("unattended combat deals one persistent strike after ten real minutes and does not duplicate it", () => {
  const started = startCombat(fresh("Ten Minute AFK Tester"), "Bamboo Bandit");
  assert.equal(started.ok, true);
  const initialized = advanceLivingWorldTick(started.save, 1_000);
  assert.equal(initialized.livingWorld.combat?.active, true);
  assert.equal(initialized.livingWorld.combat?.nextIdleDamageAtMs, 601_000);
  assert.equal(initialized.health, started.save.health);

  const afterTenMinutes = advanceLivingWorldTick(initialized, 601_000);
  assert.ok(afterTenMinutes.health < initialized.health);
  assert.equal(afterTenMinutes.livingWorld.events.filter((event) => event.kind === "combat.idle-damage").length, 1);

  const repeated = advanceLivingWorldTick(afterTenMinutes, 601_000);
  assert.equal(repeated.health, afterTenMinutes.health);
  assert.equal(repeated.livingWorld.events.filter((event) => event.kind === "combat.idle-damage").length, 1);
});
