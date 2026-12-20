import assert from "node:assert/strict";
import test from "node:test";
import { attemptSkillCheck, combatTurn, fresh, startCombat } from "./engine";

test("tabletop skill checks adapt Atom attributes and advance the persisted deterministic seed", () => {
  const save = fresh("Tabletop");
  const first = attemptSkillCheck(save, "perception", 12);
  const replay = attemptSkillCheck(save, "perception", 12);
  assert.equal(first.roll, replay.roll);
  assert.equal(first.total, replay.total);
  assert.notEqual(first.save.seed, save.seed);
  assert.equal(first.dice.length, 1);
  assert.equal(first.save.journal.at(-1)?.title, "Perception check");
});

test("mastery level grants proficiency and expertise to mapped tabletop skills", () => {
  const save = fresh("Mastery");
  const untrained = attemptSkillCheck(save, "athletics", 10);
  const proficientSave = structuredClone(save);
  proficientSave.skills.unarmed.level = 2;
  const proficient = attemptSkillCheck(proficientSave, "athletics", 10);
  const expertSave = structuredClone(save);
  expertSave.skills.unarmed.level = 5;
  const expert = attemptSkillCheck(expertSave, "athletics", 10);
  assert.equal(proficient.modifier - untrained.modifier, 2);
  assert.equal(expert.modifier - untrained.modifier, 4);
});

test("advantage and disadvantage show both dice and persist the final random seed", () => {
  const save = fresh("Modes");
  const advantage = attemptSkillCheck(save, "stealth", 12, "advantage");
  const disadvantage = attemptSkillCheck(save, "stealth", 12, "disadvantage");
  assert.equal(advantage.dice.length, 2);
  assert.equal(disadvantage.dice.length, 2);
  assert.equal(advantage.roll, Math.max(...advantage.dice.map((die) => die.value)));
  assert.equal(disadvantage.roll, Math.min(...disadvantage.dice.map((die) => die.value)));
  assert.equal(advantage.save.seed, disadvantage.save.seed);
});

test("combat attacks use the shared tabletop attack roll and expose the d20 result", () => {
  const save = fresh("Combat d20");
  const encounter = startCombat(save, "Bamboo Bandit").save;
  const first = combatTurn(encounter, "attack");
  const replay = combatTurn(encounter, "attack");
  assert.ok("attack" in first && first.attack);
  assert.equal(first.attack.roll, replay.attack?.roll);
  assert.equal(first.attack.total, replay.attack?.total);
  assert.notEqual(first.save.seed, encounter.seed);
});
