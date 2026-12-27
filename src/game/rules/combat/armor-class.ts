import { getAbilityModifier } from "@/game/character/types";

export type ArmorCategory = "light" | "medium" | "heavy";

export type ArmorProfile = {
  category: ArmorCategory;
  baseArmorClass: number;
};

export type ArmorClassInput = {
  agilityScore: number;
  armor?: ArmorProfile;
  shieldBonus?: number;
  otherBonus?: number;
};

export type ArmorClassBreakdown = {
  baseArmorClass: number;
  agilityModifier: number;
  appliedAgilityModifier: number;
  shieldBonus: number;
  otherBonus: number;
  total: number;
};

/**
 * SRD 5.2.1 base Armor Class calculation.
 * Unarmored: 10 + Agility modifier.
 * Light armor: armor base AC + full Agility modifier.
 * Medium armor: armor base AC + Agility modifier capped at +2.
 * Heavy armor: armor base AC without an Agility modifier.
 *
 * Armor catalogue values and shields are supplied by equipment data. This
 * calculation intentionally does not choose among alternate class-feature AC bases.
 */
export function calculateArmorClass(input: ArmorClassInput): ArmorClassBreakdown {
  const agilityModifier = getAbilityModifier(input.agilityScore);
  const baseArmorClass = input.armor?.baseArmorClass ?? 10;
  if (!Number.isInteger(baseArmorClass) || baseArmorClass < 1 || baseArmorClass > 40) {
    throw new RangeError("Base Armor Class must be an integer between 1 and 40.");
  }

  const shieldBonus = input.shieldBonus ?? 0;
  const otherBonus = input.otherBonus ?? 0;
  for (const [label, value] of [["Shield bonus", shieldBonus], ["Other bonus", otherBonus]] as const) {
    if (!Number.isSafeInteger(value) || value < -20 || value > 20) {
      throw new RangeError(label + " must be an integer between -20 and 20.");
    }
  }

  let appliedAgilityModifier = agilityModifier;
  if (input.armor?.category === "medium") {
    appliedAgilityModifier = Math.min(2, agilityModifier);
  } else if (input.armor?.category === "heavy") {
    appliedAgilityModifier = 0;
  }

  return {
    baseArmorClass,
    agilityModifier,
    appliedAgilityModifier,
    shieldBonus,
    otherBonus,
    total: baseArmorClass + appliedAgilityModifier + shieldBonus + otherBonus,
  };
}
