import { describe, expect, it } from "vitest";
import { deriveCharacterStats } from "@/game/character/derived-stats";
import { CharacterRecordSchema, DEFAULT_ABILITY_SCORES } from "@/game/character/types";

const baseCharacter = CharacterRecordSchema.parse({
  id: "00000000-0000-4000-8000-000000000001",
  schemaVersion: 1,
  name: "Derived Stats Tester",
  martialPath: "Wanderer",
  abilityScores: { ...DEFAULT_ABILITY_SCORES, agility: 14, perception: 14 },
  skillProficiencies: [],
  expertiseSkills: [],
  savingThrowProficiencies: [],
  weaponProficiencies: [],
  level: 1,
  experience: 0,
  createdAt: "2026-12-28T00:00:00.000Z",
  updatedAt: "2026-12-28T00:00:00.000Z",
});

describe("derived character statistics", () => {
  it("derives initiative, passive perception and unarmored AC", () => {
    const stats = deriveCharacterStats(baseCharacter);
    expect(stats.initiativeModifier).toBe(2);
    expect(stats.passivePerception).toBe(12);
    expect(stats.armorClass).toBe(12);
    expect(stats.proficiencyBonus).toBe(2);
  });

  it("includes proficiency in passive perception", () => {
    const character = {
      ...baseCharacter,
      skillProficiencies: ["perception" as const],
    };
    expect(deriveCharacterStats(character).passivePerception).toBe(14);
  });

  it("doubles an expert skill's proficiency contribution", () => {
    const character = {
      ...baseCharacter,
      skillProficiencies: ["stealth" as const],
      expertiseSkills: ["stealth" as const],
    };
    expect(deriveCharacterStats(character).skillModifiers.stealth).toBe(4);
  });

  it("includes saving-throw proficiency in the derived modifier", () => {
    const character = {
      ...baseCharacter,
      savingThrowProficiencies: ["agility" as const],
    };
    expect(deriveCharacterStats(character).savingThrowModifiers.agility).toBe(4);
  });

  it("resolves equipped armor and shield modifiers", () => {
    const stats = deriveCharacterStats(baseCharacter, {
      armor: { category: "medium", baseArmorClass: 13 },
      shieldBonus: 2,
    });
    expect(stats.armorClass).toBe(17);
  });

  it("rejects a level outside the rules progression", () => {
    expect(() => deriveCharacterStats({ ...baseCharacter, level: 21 })).toThrow(RangeError);
  });
});
