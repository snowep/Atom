import assert from "node:assert/strict";
import test from "node:test";
import {
  abilityModifier, calculateArmorClass, combineRollModes, orderInitiative, proficiencyBonus,
  resolveAbilityCheck, resolveAttackRoll, resolveDamageWhileDying, resolveDeathSavingThrow,
  resolveSavingThrow, resolveSkillCheck, rollAttackDamage, rollD20, rollDamage, rollInitiative,
  spendTurnResource, startTurnBudget,
  type AbilityScores,
} from "./tabletop-rules";

const scores: AbilityScores = {
  strength: 16, dexterity: 14, constitution: 12,
  intelligence: 10, wisdom: 13, charisma: 8,
};

test("ability modifiers and proficiency follow the tabletop progression", () => {
  assert.equal(abilityModifier(10), 0);
  assert.equal(abilityModifier(8), -1);
  assert.equal(abilityModifier(20), 5);
  assert.equal(proficiencyBonus(1), 2);
  assert.equal(proficiencyBonus(5), 3);
  assert.equal(proficiencyBonus(9), 4);
  assert.equal(proficiencyBonus(17), 6);
  assert.throws(() => abilityModifier(31), /between 1 and 30/);
});

test("d20 rolls are deterministic and advantage keeps the higher die", () => {
  const normal = rollD20(12345);
  const advantage = rollD20(12345, "advantage");
  const disadvantage = rollD20(12345, "disadvantage");
  assert.equal(normal.dice.length, 1);
  assert.equal(advantage.dice.length, 2);
  assert.equal(disadvantage.dice.length, 2);
  assert.equal(advantage.selected, Math.max(...advantage.dice.map((die) => die.value)));
  assert.equal(disadvantage.selected, Math.min(...disadvantage.dice.map((die) => die.value)));
  assert.deepEqual(rollD20(12345, "advantage"), advantage);
});

test("advantage and disadvantage cancel regardless of how many sources grant them", () => {
  assert.equal(combineRollModes([]), "normal");
  assert.equal(combineRollModes(["advantage", "advantage"]), "advantage");
  assert.equal(combineRollModes(["disadvantage"]), "disadvantage");
  assert.equal(combineRollModes(["advantage", "disadvantage"]), "normal");
  assert.equal(combineRollModes(["advantage", "advantage", "disadvantage"]), "normal");
  assert.equal(combineRollModes(["advantage", "disadvantage", "disadvantage"]), "normal");
  assert.equal(rollD20(9876, combineRollModes(["advantage", "disadvantage"])).dice.length, 1);
});

test("skill checks add the correct ability and proficiency or expertise", () => {
  const untrained = resolveSkillCheck({
    seed: 12345, scores, skill: "athletics", difficultyClass: 10, characterLevel: 1,
  });
  const proficient = resolveSkillCheck({
    seed: 12345, scores, skill: "athletics", difficultyClass: 10, characterLevel: 1, proficient: true,
  });
  const expert = resolveSkillCheck({
    seed: 12345, scores, skill: "athletics", difficultyClass: 10, characterLevel: 1, proficient: true, expertise: true,
  });
  assert.equal(proficient.modifier - untrained.modifier, 2);
  assert.equal(expert.modifier - untrained.modifier, 4);
  assert.throws(() => resolveSkillCheck({
    seed: 12345, scores, skill: "athletics", difficultyClass: 10, characterLevel: 1, expertise: true,
  }), /requires proficiency/);
});

test("saving throws apply ability modifier and optional proficiency", () => {
  const plain = resolveSavingThrow({
    seed: 2468, scores, ability: "constitution", difficultyClass: 12, characterLevel: 5,
  });
  const trained = resolveSavingThrow({
    seed: 2468, scores, ability: "constitution", difficultyClass: 12, characterLevel: 5, proficient: true,
  });
  assert.equal(trained.modifier - plain.modifier, 3);
});

test("natural 20 is a critical attack hit and natural 1 always misses", () => {
  let seed = 1;
  let sawTwenty = false;
  let sawOne = false;
  for (let index = 0; index < 2000 && (!sawTwenty || !sawOne); index += 1) {
    const result = resolveAttackRoll({ seed, attackModifier: 0, targetArmorClass: 100 });
    if (result.selected === 20) {
      sawTwenty = true;
      assert.equal(result.hit, true);
      assert.equal(result.criticalHit, true);
    }
    if (result.selected === 1) {
      sawOne = true;
      assert.equal(result.hit, false);
    }
    seed = result.nextSeed;
  }
  assert.ok(sawTwenty && sawOne);
});

test("ability checks compare total to DC without automatic natural-20 success", () => {
  let seed = 1;
  let foundTwenty = false;
  for (let index = 0; index < 2000 && !foundTwenty; index += 1) {
    const result = resolveAbilityCheck({ seed, scores, ability: "intelligence", difficultyClass: 100 });
    if (result.selected === 20) {
      foundTwenty = true;
      assert.equal(result.success, false);
      assert.equal(result.critical, "natural-20");
    }
    seed = result.nextSeed;
  }
  assert.ok(foundTwenty);
});

test("damage expressions roll deterministically and reject unsafe bounds", () => {
  const damage = rollDamage(4321, "2d6+3");
  assert.equal(damage.rolls.length, 2);
  assert.equal(damage.total, damage.rolls[0] + damage.rolls[1] + 3);
  assert.deepEqual(rollDamage(4321, "2d6+3"), damage);
  assert.throws(() => rollDamage(4321, "99d6"), /1–20 dice/);
  assert.throws(() => rollDamage(4321, "fire"), /dice expression/);
});

test("initiative is descending with deterministic dexterity and ID tie breaks", () => {
  const ordered = orderInitiative([
    { id: "b", initiative: 12, dexterity: 14 },
    { id: "c", initiative: 12, dexterity: 16 },
    { id: "a", initiative: 18, dexterity: 8 },
  ]);
  assert.deepEqual(ordered.map((entry) => entry.id), ["a", "c", "b"]);
  assert.throws(() => orderInitiative([
    { id: "same", initiative: 1, dexterity: 1 },
    { id: "same", initiative: 2, dexterity: 2 },
  ]), /unique/);
});

test("turn budget enforces action, bonus action, reaction and movement limits", () => {
  let budget = startTurnBudget(30);
  const action = spendTurnResource(budget, "action");
  assert.equal(action.ok, true);
  budget = action.budget;
  assert.equal(spendTurnResource(budget, "action").ok, false);
  const bonus = spendTurnResource(budget, "bonus-action");
  assert.equal(bonus.ok, true);
  const reaction = spendTurnResource(bonus.budget, "reaction");
  assert.equal(reaction.ok, true);
  const movement = spendTurnResource(reaction.budget, "movement", 25);
  assert.equal(movement.budget.movementRemaining, 5);
  assert.equal(spendTurnResource(movement.budget, "movement", 10).ok, false);
  assert.equal(spendTurnResource(movement.budget, "movement", 0).ok, false);
});


test("a natural 1 on an ability check is not an automatic failure", () => {
  let seed = 1;
  let foundNaturalOne = false;
  for (let index = 0; index < 2000 && !foundNaturalOne; index += 1) {
    const result = resolveAbilityCheck({
      seed, scores: { ...scores, strength: 20 }, ability: "strength", difficultyClass: 0,
    });
    if (result.selected === 1) {
      foundNaturalOne = true;
      assert.equal(result.success, true);
      assert.equal(result.total, 6);
    }
    seed = result.nextSeed;
  }
  assert.ok(foundNaturalOne);
});

test("natural 1 and natural 20 on saving throws still compare the total to the DC", () => {
  let seed = 1;
  let foundNaturalOne = false;
  let foundNaturalTwenty = false;
  for (let index = 0; index < 4000 && (!foundNaturalOne || !foundNaturalTwenty); index += 1) {
    const result = resolveSavingThrow({
      seed, scores: { ...scores, strength: 20 }, ability: "strength",
      difficultyClass: 0, characterLevel: 1, proficient: true,
    });
    if (result.selected === 1) {
      foundNaturalOne = true;
      assert.equal(result.success, true);
      assert.equal(result.total, 8);
    }
    const hardSave = resolveSavingThrow({
      seed, scores, ability: "strength", difficultyClass: 100, characterLevel: 1,
    });
    if (hardSave.selected === 20) {
      foundNaturalTwenty = true;
      assert.equal(hardSave.success, false);
    }
    seed = result.nextSeed;
  }
  assert.ok(foundNaturalOne && foundNaturalTwenty);
});


test("critical hits double damage dice and add flat modifiers only once", () => {
  const normal = rollAttackDamage(2468, "2d6+4");
  const critical = rollAttackDamage(2468, "2d6+4", true);
  assert.equal(normal.rolls.length, 2);
  assert.equal(critical.rolls.length, 4);
  assert.deepEqual(critical.rolls.slice(0, 2), normal.rolls);
  assert.equal(critical.modifier, 4);
  assert.equal(critical.total, critical.rolls.reduce((sum, value) => sum + value, 4));
  assert.equal(critical.nextSeed, rollDamage(normal.nextSeed, "2d6").nextSeed);
  assert.throws(() => rollAttackDamage(2468, "21d6", true), /1–20 dice/);
});

test("armor class uses one base calculation and applies the allowed Dexterity contribution", () => {
  assert.equal(calculateArmorClass({ dexterityScore: 14 }), 12);
  assert.equal(calculateArmorClass({ dexterityScore: 18, baseArmorClass: 15, maxDexterityModifier: 2 }), 17);
  assert.equal(calculateArmorClass({ dexterityScore: 18, baseArmorClass: 16, maxDexterityModifier: null }), 16);
  assert.equal(calculateArmorClass({ dexterityScore: 14, shieldBonus: 2, otherBonus: 1 }), 15);
  assert.throws(() => calculateArmorClass({ dexterityScore: 14, maxDexterityModifier: -1 }), /between 0 and 20/);
});

test("initiative rolls are deterministic and include Dexterity and authored bonuses", () => {
  const first = rollInitiative(12345, 3, 1);
  assert.deepEqual(rollInitiative(12345, 3, 1), first);
  assert.equal(first.total, first.selected + 4);
  assert.throws(() => rollInitiative(12345, 1.5), /must be integers/);
});

test("death saving throws track successes, failures, critical rolls and stabilization", () => {
  const findSeed = (value: number) => {
    for (let seed = 1; seed < 100_000; seed += 1) {
      if (rollD20(seed).selected === value) return seed;
    }
    throw new Error(`Could not find a deterministic seed for ${value}.`);
  };
  const naturalOne = resolveDeathSavingThrow(findSeed(1), 0, 1);
  assert.equal(naturalOne.status, "dead");
  assert.equal(naturalOne.failures, 3);

  const naturalTwenty = resolveDeathSavingThrow(findSeed(20), 2, 2);
  assert.equal(naturalTwenty.status, "conscious");
  assert.equal(naturalTwenty.hitPointsGained, 1);
  assert.equal(naturalTwenty.successes, 0);
  assert.equal(naturalTwenty.failures, 0);

  const success = resolveDeathSavingThrow(findSeed(10), 2, 0);
  assert.equal(success.status, "stable");
  assert.equal(success.successes, 0);
  assert.equal(success.failures, 0);
});

test("damage while dying adds one failure, two for a critical hit, or causes massive-damage death", () => {
  assert.deepEqual(resolveDamageWhileDying({
    successes: 1, failures: 0, damage: 4, hitPointMaximum: 20,
  }), { successes: 1, failures: 1, status: "dying" });
  assert.deepEqual(resolveDamageWhileDying({
    successes: 1, failures: 1, damage: 4, hitPointMaximum: 20, criticalHit: true,
  }), { successes: 1, failures: 3, status: "dead" });
  assert.deepEqual(resolveDamageWhileDying({
    successes: 0, failures: 0, damage: 20, hitPointMaximum: 20,
  }), { successes: 0, failures: 0, status: "dead" });
  assert.throws(() => resolveDamageWhileDying({
    successes: 0, failures: 0, damage: 0, hitPointMaximum: 20,
  }), /positive whole number/);
});
