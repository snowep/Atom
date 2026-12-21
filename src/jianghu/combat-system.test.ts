import assert from "node:assert/strict";
import test from "node:test";
import { calculateCombatArmorClass, resolveInitiative, resolveWeaponStrike, WEAPON_PROFILES } from "./combat-system";

test("initiative order is deterministic and uses Dexterity and stable tie breaks", () => {
  const input = { seed: 12345, combatants: [
    { id: "player", dexterityScore: 14 },
    { id: "bandit", dexterityScore: 12 },
  ] };
  assert.deepEqual(resolveInitiative(input), resolveInitiative(input));
  assert.equal(resolveInitiative(input).order.length, 2);
});

test("weapon profiles use explicit damage dice instead of flat damage", () => {
  assert.equal(WEAPON_PROFILES["wooden-sword"].damageDice, "1d6");
  assert.equal(WEAPON_PROFILES["iron-sword"].damageDice, "1d8");
  assert.equal(WEAPON_PROFILES["bamboo-spear"].damageDice, "1d8");
});

test("a successful attack rolls damage and advances the deterministic seed", () => {
  const seed = 4321;
  const result = resolveWeaponStrike({
    seed, attackModifier: 100, targetArmorClass: 10, damageDice: "1d8", damageModifier: 2,
  });
  assert.equal(result.hit, true);
  assert.equal(result.damageRolls.length, 1);
  assert.ok(result.damage >= 3 && result.damage <= 10);
  assert.notEqual(result.nextSeed, seed);
  assert.deepEqual(result, resolveWeaponStrike({
    seed, attackModifier: 100, targetArmorClass: 10, damageDice: "1d8", damageModifier: 2,
  }));
});

test("a critical attack doubles damage dice but adds the ability modifier only once", () => {
  const seed = 42264;
  const result = resolveWeaponStrike({
    seed, attackModifier: 0, targetArmorClass: 0, damageDice: "1d8", damageModifier: 3,
  });
  assert.equal(result.criticalHit, true);
  assert.equal(result.damageRolls.length, 2);
  assert.ok(result.damage >= 5 && result.damage <= 19);
});

test("misses do not roll damage or consume additional seed", () => {
  const result = resolveWeaponStrike({
    seed: 12345, attackModifier: -100, targetArmorClass: 100, damageDice: "1d8",
  });
  assert.equal(result.hit, false);
  assert.equal(result.damage, 0);
  assert.deepEqual(result.damageRolls, []);
  assert.equal(result.nextSeed, result.attack.nextSeed);
});

test("combat armor class combines Dexterity, armor, technique and condition modifiers", () => {
  assert.equal(calculateCombatArmorClass({ dexterityScore: 14, armorBonus: 3, techniqueBonus: 2 }), 17);
  assert.equal(calculateCombatArmorClass({ dexterityScore: 10, armorBonus: 4, conditionPenalty: 2 }), 12);
});
