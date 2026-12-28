import type { AbilityKey, SkillKey } from "./types";
import type { WeaponId } from "@/game/rules/combat/weapons";

export const MARTIAL_PATH_IDS = [
  "Wanderer",
  "Iron Guard",
  "Shadow Disciple",
  "Cloud Archer",
] as const;

export type MartialPathId = (typeof MARTIAL_PATH_IDS)[number];
export type MartialPathHitDie = 6 | 8 | 10 | 12;

export type MartialPathDefinition = {
  id: MartialPathId;
  description: string;
  hitDie: MartialPathHitDie;
  skillProficiencies: readonly SkillKey[];
  savingThrowProficiencies: readonly AbilityKey[];
  weaponProficiencies: readonly WeaponId[];
  trainingSource: string;
  hitDieSource: string;
  progressionSource: string;
};

/**
 * Atom-original training packages. The names, descriptions and proficiency
 * assignments belong to Atom; the Hit Die options and level/XP progression
 * reference SRD 5.2.1 character advancement rules.
 *
 * These packages establish starting training only. They do not imply class
 * features, subclass features, or automatic feature grants at later levels.
 */
export const MARTIAL_PATH_CATALOG = {
  Wanderer: {
    id: "Wanderer",
    description: "A self-taught traveller with broad fieldcraft and adaptable weapon training.",
    hitDie: 8,
    skillProficiencies: ["survival", "insight"],
    savingThrowProficiencies: ["agility", "perception"],
    weaponProficiencies: ["straight-sword", "spear", "wooden-staff", "shortbow"],
    trainingSource: "Atom original: generalist field training package.",
    hitDieSource: "SRD 5.2.1, Character Creation: class Hit Die and Hit Points.",
    progressionSource: "SRD 5.2.1, Character Advancement: XP thresholds and proficiency bonus.",
  },
  "Iron Guard": {
    id: "Iron Guard",
    description: "A disciplined frontline protector trained in endurance and direct engagement.",
    hitDie: 10,
    skillProficiencies: ["athletics", "intimidation"],
    savingThrowProficiencies: ["physicalPower", "vitality"],
    weaponProficiencies: ["straight-sword", "spear", "wooden-staff"],
    trainingSource: "Atom original: guard and frontline weapon training package.",
    hitDieSource: "SRD 5.2.1, Character Creation: class Hit Die and Hit Points.",
    progressionSource: "SRD 5.2.1, Character Advancement: XP thresholds and proficiency bonus.",
  },
  "Shadow Disciple": {
    id: "Shadow Disciple",
    description: "A mobile practitioner focused on awareness, precision, and quiet movement.",
    hitDie: 8,
    skillProficiencies: ["acrobatics", "stealth"],
    savingThrowProficiencies: ["agility", "comprehension"],
    weaponProficiencies: ["straight-sword", "wooden-staff"],
    trainingSource: "Atom original: mobility and covert movement training package.",
    hitDieSource: "SRD 5.2.1, Character Creation: class Hit Die and Hit Points.",
    progressionSource: "SRD 5.2.1, Character Advancement: XP thresholds and proficiency bonus.",
  },
  "Cloud Archer": {
    id: "Cloud Archer",
    description: "A ranged specialist trained to read terrain and strike from a distance.",
    hitDie: 10,
    skillProficiencies: ["perception", "survival"],
    savingThrowProficiencies: ["agility", "perception"],
    weaponProficiencies: ["shortbow", "spear"],
    trainingSource: "Atom original: ranged and wilderness training package.",
    hitDieSource: "SRD 5.2.1, Character Creation: class Hit Die and Hit Points.",
    progressionSource: "SRD 5.2.1, Character Advancement: XP thresholds and proficiency bonus.",
  },
} as const satisfies Record<MartialPathId, MartialPathDefinition>;

export function isMartialPathId(value: string): value is MartialPathId {
  return (MARTIAL_PATH_IDS as readonly string[]).includes(value);
}

export function getMartialPathDefinition(value: string): MartialPathDefinition {
  if (!isMartialPathId(value)) {
    throw new RangeError("Choose a martial path from the training catalogue.");
  }
  return MARTIAL_PATH_CATALOG[value];
}
