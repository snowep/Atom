import { describe, expect, it } from "vitest";
import {
  calculateD20Modifier,
  getAbilityForSkill,
  getAppliedProficiencyBonus,
  getProficiencyBonus,
  resolveD20Test,
  resolveContestedAbilityCheck,
} from "@/game/rules/d20";
import type { RandomSource } from "@/game/rules/dice";

class FixedRandomSource implements RandomSource {
  constructor(private readonly values: number[]) {}
  nextInt(minInclusive: number, maxExclusive: number): number {
    const value = this.values.shift();
    if (value === undefined) throw new Error("No deterministic random value remains.");
    if (value < minInclusive || value >= maxExclusive) {
      throw new Error("Deterministic random value outside requested range.");
    }
    return value;
  }
}

describe("SRD-derived D20 rules", () => {
  it("maps SRD abilities to Atom's adapted attribute vocabulary", () => {
    expect(getAbilityForSkill("athletics")).toBe("physicalPower");
    expect(getAbilityForSkill("acrobatics")).toBe("agility");
    expect(getAbilityForSkill("animalHandling")).toBe("perception");
    expect(getAbilityForSkill("arcana")).toBe("comprehension");
    expect(getAbilityForSkill("persuasion")).toBe("presence");
  });

  it("uses the proficiency bonus table at all level boundaries", () => {
    expect([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(getProficiencyBonus))
      .toEqual([2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
    expect(() => getProficiencyBonus(0)).toThrow(RangeError);
    expect(() => getProficiencyBonus(21)).toThrow(RangeError);
  });

  it("does not stack duplicate proficiency sources and supports Expertise", () => {
    expect(getAppliedProficiencyBonus(5, false)).toBe(0);
    expect(getAppliedProficiencyBonus(5, true)).toBe(3);
    expect(getAppliedProficiencyBonus(5, true, true)).toBe(6);
    expect(() => getAppliedProficiencyBonus(5, false, true)).toThrow(RangeError);
  });

  it("calculates an ability modifier, proficiency and circumstantial modifier", () => {
    expect(calculateD20Modifier({
      abilityScore: 15,
      level: 5,
      proficient: true,
      otherModifier: -1,
    })).toEqual({
      abilityModifier: 2,
      proficiencyBonus: 3,
      proficiencyApplied: 3,
      otherModifier: -1,
      totalModifier: 4,
    });
  });

  it("resolves an ability check against a DC using the two-d20 advantage procedure", () => {
    const result = resolveD20Test({
      kind: "ability-check",
      ability: "agility",
      abilityScore: 14,
      level: 1,
      proficient: true,
      targetNumber: 15,
      mode: "advantage",
    }, new FixedRandomSource([3, 15]));

    expect(result.roll.total).toBe(15);
    expect(result.abilityModifier).toBe(2);
    expect(result.proficiencyApplied).toBe(2);
    expect(result.total).toBe(19);
    expect(result.success).toBe(true);
    expect(result.roll.checkMode).toBe("advantage");
  });

  it("resolves a saving throw without proficiency when it is not trained", () => {
    const result = resolveD20Test({
      kind: "saving-throw",
      ability: "vitality",
      abilityScore: 8,
      level: 9,
      proficient: false,
      targetNumber: 12,
    }, new FixedRandomSource([12]));

    expect(result.total).toBe(11);
    expect(result.success).toBe(false);
    expect(result.proficiencyBonus).toBe(4);
    expect(result.proficiencyApplied).toBe(0);
  });

  it("resolves a proficient attack roll against a target defense", () => {
    const result = resolveD20Test({
      kind: "attack-roll",
      ability: "physicalPower",
      abilityScore: 18,
      level: 5,
      proficient: true,
      targetNumber: 16,
      otherModifier: 1,
      mode: "normal",
    }, new FixedRandomSource([8]));

    expect(result.total).toBe(16);
    expect(result.success).toBe(true);
  });
  it("makes a natural 20 an automatic critical hit on attacks", () => {
    const result = resolveD20Test({
      kind: "attack-roll",
      ability: "physicalPower",
      abilityScore: 1,
      level: 1,
      targetNumber: 50,
    }, new FixedRandomSource([20]));

    expect(result.naturalRoll).toBe(20);
    expect(result.criticalHit).toBe(true);
    expect(result.success).toBe(true);
    expect(result.total).toBe(15);
  });

  it("makes a natural 1 an automatic miss on attacks despite a high total", () => {
    const result = resolveD20Test({
      kind: "attack-roll",
      ability: "physicalPower",
      abilityScore: 30,
      level: 20,
      proficient: true,
      targetNumber: 1,
    }, new FixedRandomSource([1]));

    expect(result.naturalRoll).toBe(1);
    expect(result.criticalHit).toBe(false);
    expect(result.total).toBe(17);
    expect(result.success).toBe(false);
  });

  it("resolves opposed ability checks and identifies the higher total", () => {
    const result = resolveContestedAbilityCheck(
      { abilityScore: 14, level: 1 },
      { abilityScore: 10, level: 1 },
      new FixedRandomSource([10, 10]),
    );

    expect(result.first.total).toBe(12);
    expect(result.second.total).toBe(10);
    expect(result.winner).toBe("first");
    expect(result.tied).toBe(false);
  });

  it("treats equal contested totals as a tie with no winner", () => {
    const result = resolveContestedAbilityCheck(
      { abilityScore: 14, level: 1 },
      { abilityScore: 10, level: 1 },
      new FixedRandomSource([10, 12]),
    );

    expect(result.first.total).toBe(12);
    expect(result.second.total).toBe(12);
    expect(result.winner).toBeNull();
    expect(result.tied).toBe(true);
  });

  it("does not treat a natural 20 as automatic success on ability checks", () => {
    const result = resolveD20Test({
      kind: "ability-check",
      ability: "physicalPower",
      abilityScore: 1,
      level: 1,
      targetNumber: 16,
    }, new FixedRandomSource([20]));

    expect(result.naturalRoll).toBe(20);
    expect(result.criticalHit).toBe(false);
    expect(result.total).toBe(15);
    expect(result.success).toBe(false);
  });
});
