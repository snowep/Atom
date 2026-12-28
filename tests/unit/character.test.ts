import { describe, expect, it } from "vitest";
import { CharacterCreateInputSchema, DEFAULT_ABILITY_SCORES, getAbilityModifier, getAbilityModifiers } from "@/game/character/types";
import { getPointBuyCost } from "@/game/character/creation";
import { getMartialPathDefinition, MARTIAL_PATH_IDS } from "@/game/character/martial-paths";

describe("character attributes", () => {
  it("uses the SRD-derived ability modifier progression", () => {
    expect(getAbilityModifier(3)).toBe(-4);
    expect(getAbilityModifier(8)).toBe(-1);
    expect(getAbilityModifier(10)).toBe(0);
    expect(getAbilityModifier(15)).toBe(2);
    expect(getAbilityModifier(20)).toBe(5);
  });

  it("rejects ability values outside the supported saved score range", () => {
    expect(() => getAbilityModifier(0)).toThrow(RangeError);
    expect(() => getAbilityModifier(31)).toThrow(RangeError);
  });

  it("defaults a new character to six 10s within the point-buy budget", () => {
    const result = CharacterCreateInputSchema.parse({ name: "Mei Qinglan" });
    expect(result.abilityScores).toEqual(DEFAULT_ABILITY_SCORES);
    expect(getPointBuyCost(result.abilityScores)).toBe(12);
    expect(result.martialPath).toBe("Wanderer");
  });

  it("provides explicit Atom martial-path training packages and progression sources", () => {
    expect(MARTIAL_PATH_IDS).toEqual(["Wanderer", "Iron Guard", "Shadow Disciple", "Cloud Archer"]);
    expect(getMartialPathDefinition("Iron Guard")).toMatchObject({
      hitDie: 10,
      skillProficiencies: ["athletics", "intimidation"],
      savingThrowProficiencies: ["physicalPower", "vitality"],
      weaponProficiencies: ["straight-sword", "spear", "wooden-staff"],
    });
    for (const pathId of MARTIAL_PATH_IDS) {
      const path = getMartialPathDefinition(pathId);
      expect(path.hitDieSource).toContain("SRD 5.2.1");
      expect(path.progressionSource).toContain("Character Advancement");
      expect(path.trainingSource).toContain("Atom original");
    }
    expect(() => getMartialPathDefinition("Unknown Path")).toThrow(RangeError);
  });

  it("trims and normalizes names while rejecting control characters", () => {
    const result = CharacterCreateInputSchema.parse({ name: "  Lin  " });
    expect(result.name).toBe("Lin");
    expect(CharacterCreateInputSchema.parse({ name: "Jose\\u0301" }).name).toBe("José");
    expect(CharacterCreateInputSchema.safeParse({ name: " " }).success).toBe(false);
    expect(CharacterCreateInputSchema.safeParse({ name: "Bad\\nName" }).success).toBe(false);
    expect(CharacterCreateInputSchema.safeParse({ name: "Bad\\u007fName" }).success).toBe(false);
    expect(CharacterCreateInputSchema.safeParse({ name: "Unknown", martialPath: "Unlisted Path" }).success).toBe(false);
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

  it("accepts an exact 27-point-buy allocation", () => {
    const scores = {
      physicalPower: 15,
      agility: 14,
      vitality: 13,
      comprehension: 12,
      perception: 10,
      presence: 8,
    };
    expect(getPointBuyCost(scores)).toBe(27);
    expect(CharacterCreateInputSchema.safeParse({ name: "Point Buyer", abilityScores: scores }).success).toBe(true);
  });

  it("rejects scores outside 8–15 and point-buy allocations over 27", () => {
    expect(CharacterCreateInputSchema.safeParse({
      name: "Too Strong",
      abilityScores: { ...DEFAULT_ABILITY_SCORES, physicalPower: 16 },
    }).success).toBe(false);
    expect(CharacterCreateInputSchema.safeParse({
      name: "Too Weak",
      abilityScores: { ...DEFAULT_ABILITY_SCORES, agility: 7 },
    }).success).toBe(false);
    expect(CharacterCreateInputSchema.safeParse({
      name: "Over Budget",
      abilityScores: {
        physicalPower: 15,
        agility: 15,
        vitality: 15,
        comprehension: 10,
        perception: 10,
        presence: 10,
      },
    }).success).toBe(false);
  });
});
