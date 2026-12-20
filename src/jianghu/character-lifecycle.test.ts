import assert from "node:assert/strict";
import test from "node:test";
import {
  GAME_MINUTES_PER_YEAR,
  advanceCalendarByRealMilliseconds,
  canCharacterTakeActions,
  contractSickness,
  createCharacterLife,
  createGameCalendar,
  getCharacterAgeYears,
  getLifeStage,
  resolveDeathSavingThrow,
  resolveNaturalDeath,
  reviveStabilizedCharacter,
  startDeathSaving,
  treatSickness,
} from "./character-lifecycle";

test("calendar advances at exactly three times real elapsed time and carries fractions", () => {
  const oneSecond = advanceCalendarByRealMilliseconds(createGameCalendar(), 1_000);
  assert.deepEqual(oneSecond, { gameMinute: 0, remainderMilliseconds: 3_000 });
  const next = advanceCalendarByRealMilliseconds(oneSecond, 19_000);
  assert.deepEqual(next, { gameMinute: 1, remainderMilliseconds: 0 });
  const oneRealDay = advanceCalendarByRealMilliseconds(createGameCalendar(), 86_400_000);
  assert.equal(oneRealDay.gameMinute, 3 * 24 * 60);
});

test("calendar rejects invalid elapsed time and preserves safe integer bounds", () => {
  assert.throws(() => advanceCalendarByRealMilliseconds(createGameCalendar(), -1));
  assert.throws(() => advanceCalendarByRealMilliseconds(createGameCalendar(), Number.MAX_SAFE_INTEGER + 1));
});

test("age and life stages derive only from persisted game minutes", () => {
  assert.equal(getCharacterAgeYears(0, GAME_MINUTES_PER_YEAR * 29 + 5), 29);
  assert.equal(getLifeStage(15), "juvenile");
  assert.equal(getLifeStage(16), "young-adult");
  assert.equal(getLifeStage(30), "adult");
  assert.equal(getLifeStage(50), "mature");
  assert.equal(getLifeStage(70), "elder");
  assert.equal(getLifeStage(85), "venerable");
  assert.throws(() => getCharacterAgeYears(10, 9));
});

test("natural old-age death immediately opens a legendary successor quest", () => {
  const life = createCharacterLife("character-1", 0, 80);
  const result = resolveNaturalDeath(life, GAME_MINUTES_PER_YEAR * 80, "sword-saint", "legendary");
  assert.equal(result.death?.cause, "old_age");
  assert.equal(result.life.status, "dead");
  assert.equal(result.events.length, 1);
  assert.equal(result.events[0].kind, "legendary-successor-quest.available");
  assert.equal(result.events[0].rewardId, "descendant-of:sword-saint");
  assert.equal(result.events[0].availableAtGameMinute, GAME_MINUTES_PER_YEAR * 80);
  assert.equal(canCharacterTakeActions(result.life), false);
});

test("fatal sickness causes immediate natural death and successor availability", () => {
  const life = createCharacterLife("character-2", 0, 100);
  const sick = contractSickness(life, { id: "winter-lung", onsetGameMinute: 100, fatalAtGameMinute: 500, severity: 5 });
  const result = resolveNaturalDeath(sick, 500, "heavenly-doctor", "legendary");
  assert.equal(result.death?.cause, "sickness");
  assert.equal(result.events.length, 1);
});

test("treatment prevents a pending sickness death", () => {
  const life = contractSickness(createCharacterLife("character-3", 0, 100), {
    id: "winter-lung", onsetGameMinute: 100, fatalAtGameMinute: 500, severity: 5,
  });
  const treated = treatSickness(life);
  const result = resolveNaturalDeath(treated, 500, "heavenly-doctor", "legendary");
  assert.equal(result.death, null);
  assert.equal(result.events.length, 0);
});

test("combat permanent death does not emit natural succession quest", () => {
  let life = startDeathSaving(createCharacterLife("character-4", 0, 100));
  life = resolveDeathSavingThrow(life, "failure", 100);
  life = resolveDeathSavingThrow(life, "failure", 101);
  life = resolveDeathSavingThrow(life, "failure", 102);
  assert.equal(life.status, "dead");
  assert.equal(life.death?.cause, "combat");
  const result = resolveNaturalDeath(life, 102, "sword-saint", "legendary");
  assert.equal(result.events.length, 0);
});

test("three successful death saves stabilize the character without allowing actions until revived", () => {
  let life = startDeathSaving(createCharacterLife("character-5", 0, 100));
  life = resolveDeathSavingThrow(life, "success", 10);
  life = resolveDeathSavingThrow(life, "success", 11);
  life = resolveDeathSavingThrow(life, "success", 12);
  assert.equal(life.status, "stabilized");
  assert.equal(canCharacterTakeActions(life), false);
  assert.equal(life.death, null);
  assert.equal(life.deathSaves, null);
  const revived = reviveStabilizedCharacter(life);
  assert.equal(revived.status, "alive");
  assert.equal(canCharacterTakeActions(revived), true);
});

test("repeated natural-death evaluation is idempotent", () => {
  const life = createCharacterLife("character-6", 0, 60);
  const first = resolveNaturalDeath(life, GAME_MINUTES_PER_YEAR * 60);
  const second = resolveNaturalDeath(first.life, GAME_MINUTES_PER_YEAR * 61, "sword-saint", "legendary");
  assert.equal(second.events.length, 0);
});
