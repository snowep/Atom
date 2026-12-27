import { describe, expect, it } from "vitest";
import {
  AbilityScoresSchema,
  CharacterCreateInputSchema,
  DEFAULT_ABILITY_SCORES,
  getAbilityModifier,
  getAbilityModifiers,
} from "@/game/character/types";

describe("character attributes", () => {
  it("uses the SRD-derived ability modifier progression", () => {
    expect(getAbilityModifier(3)).toBe(-4);
    expect(getAbilityModifier(8)).toBe(-1);
    expect(getAbilityModifier(10)).toBe(0);
    expect(getAbilityModifier(15)).toBe(2);
    expect(getAbilityModifier(20)).toBe(5);
  });

  it("rejects ability values outside the supported score range", () => {
    expect(() => getAbilityModifier(0)).toThrow(RangeError);
    expect(() => getAbilityModifier(31)).toThrow(RangeError);
    expect(AbilityScoresSchema.safeParse({ ...DEFAULT_ABILITY_SCORES, agility: 31 }).success).toBe(false);
  });

  it("defaults new characters to six scores of 10", () => {
    const result = CharacterCreateInputSchema.parse({ name: "Mei Qinglan" });
    expect(result.abilityScores).toEqual(DEFAULT_ABILITY_SCORES);
    expect(result.martialPath).toBe("Wanderer");
  });

  it("trims names and validates required character fields", () => {
    const result = CharacterCreateInputSchema.parse({ name: "  Lin  " });
    expect(result.name).toBe("Lin");
    expect(CharacterCreateInputSchema.safeParse({ name: " " }).success).toBe(false);
  });

  it("derives all six adapted modifiers", () => {
    const modifiers = getAbilityModifiers({
      physicalPower: 15,
      agility: 12,
      vitality: 8,
      comprehension: 18,
      perception: 10,
      presence: 6,
    });
    expect(modifiers).toEqual({
      physicalPower: 2,
      agility: 1,
      vitality: -1,
      comprehension: 4,
      perception: 0,
      presence: -2,
    });
  });
});
