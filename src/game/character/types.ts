import { z } from "zod";
import { getPointBuyCost, POINT_BUY_BUDGET } from "./creation";
import { isMartialPathId } from "./martial-paths";

export const ABILITY_KEYS = [
  "physicalPower", "agility", "vitality", "comprehension", "perception", "presence",
] as const;
export const SKILL_KEYS = [
  "acrobatics", "animalHandling", "arcana", "athletics", "deception", "history",
  "insight", "intimidation", "investigation", "medicine", "nature", "perception",
  "performance", "persuasion", "religion", "sleightOfHand", "stealth", "survival",
] as const;

export type AbilityKey = (typeof ABILITY_KEYS)[number];
export type AbilityScores = Record<AbilityKey, number>;
export type SkillKey = (typeof SKILL_KEYS)[number];

export const ABILITY_LABELS: Record<AbilityKey, string> = {
  physicalPower: "Physical Power",
  agility: "Agility",
  vitality: "Vitality",
  comprehension: "Comprehension",
  perception: "Perception",
  presence: "Presence",
};
export const SKILL_LABELS: Record<SkillKey, string> = {
  acrobatics: "Acrobatics",
  animalHandling: "Animal Handling",
  arcana: "Arcana",
  athletics: "Athletics",
  deception: "Deception",
  history: "History",
  insight: "Insight",
  intimidation: "Intimidation",
  investigation: "Investigation",
  medicine: "Medicine",
  nature: "Nature",
  perception: "Perception",
  performance: "Performance",
  persuasion: "Persuasion",
  religion: "Religion",
  sleightOfHand: "Sleight of Hand",
  stealth: "Stealth",
  survival: "Survival",
};

export const DEFAULT_ABILITY_SCORES: AbilityScores = {
  physicalPower: 10,
  agility: 10,
  vitality: 10,
  comprehension: 10,
  perception: 10,
  presence: 10,
};

export const AbilityScoresSchema = z.object({
  physicalPower: z.number().int().min(1).max(30),
  agility: z.number().int().min(1).max(30),
  vitality: z.number().int().min(1).max(30),
  comprehension: z.number().int().min(1).max(30),
  perception: z.number().int().min(1).max(30),
  presence: z.number().int().min(1).max(30),
}).strict();

const SkillProficiencySchema = z.array(z.enum(SKILL_KEYS)).max(SKILL_KEYS.length);
const SaveProficiencySchema = z.array(z.enum(ABILITY_KEYS)).max(ABILITY_KEYS.length);
const WeaponProficiencySchema = z.array(z.string().trim().min(1).max(60)).max(100);

const proficiencyFields = {
  skillProficiencies: SkillProficiencySchema.default([]),
  expertiseSkills: SkillProficiencySchema.default([]),
  savingThrowProficiencies: SaveProficiencySchema.default([]),
  weaponProficiencies: WeaponProficiencySchema.default([]),
};

function validateExpertise(
  value: { skillProficiencies: SkillKey[]; expertiseSkills: SkillKey[] },
  context: z.RefinementCtx,
): void {
  for (const skill of value.expertiseSkills) {
    if (!value.skillProficiencies.includes(skill)) {
      context.addIssue({
        code: "custom",
        path: ["expertiseSkills"],
        message: "Expertise requires the character to have that skill proficiency.",
      });
      break;
    }
  }
}

const StartingAbilityScoresSchema = z.object({
  physicalPower: z.number().int().min(8).max(15),
  agility: z.number().int().min(8).max(15),
  vitality: z.number().int().min(8).max(15),
  comprehension: z.number().int().min(8).max(15),
  perception: z.number().int().min(8).max(15),
  presence: z.number().int().min(8).max(15),
}).strict();

const CharacterNameSchema = z.string()
  .trim()
  .transform((name) => name.normalize("NFC"))
  .min(1)
  .max(40)
  .refine((name) => !/[\\u0000-\\u001F\\u007F-\\u009F]/u.test(name), {
    message: "Character names cannot contain control characters.",
  });

export const CharacterCreateInputSchema = z.object({
  name: CharacterNameSchema,
  martialPath: z.string().trim().min(2).max(40).default("Wanderer"),
  abilityScores: StartingAbilityScoresSchema.default(DEFAULT_ABILITY_SCORES),
  hitDie: z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]).default(8),
  ...proficiencyFields,
}).strict().superRefine((value, context) => {
  validateExpertise(value, context);
  if (!isMartialPathId(value.martialPath)) {
    context.addIssue({ code: "custom", path: ["martialPath"], message: "Choose a martial path from the training catalogue." });
  }
  const pointBuyCost = getPointBuyCost(value.abilityScores);
  if (pointBuyCost === null) {
    context.addIssue({
      code: "custom",
      path: ["abilityScores"],
      message: "Each starting ability score must be between 8 and 15.",
    });
  } else if (pointBuyCost > POINT_BUY_BUDGET) {
    context.addIssue({
      code: "custom",
      path: ["abilityScores"],
      message: "Starting ability scores exceed the 27-point buy budget.",
    });
  }
});

export const CharacterRecordSchema = z.object({
  id: z.string().uuid(),
  schemaVersion: z.literal(1),
  name: z.string().min(1).max(40),
  martialPath: z.string().min(2).max(40),
  abilityScores: AbilityScoresSchema,
  ...proficiencyFields,
  level: z.number().int().min(1).max(20),
  experience: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
}).strict().superRefine(validateExpertise);

export type CharacterCreateInput = z.input<typeof CharacterCreateInputSchema>;
export type CharacterRecord = z.infer<typeof CharacterRecordSchema>;

export function getAbilityModifier(score: number): number {
  if (!Number.isInteger(score) || score < 1 || score > 30) {
    throw new RangeError("Ability scores must be integers between 1 and 30.");
  }
  return Math.floor((score - 10) / 2);
}

export function getAbilityModifiers(scores: AbilityScores): AbilityScores {
  return {
    physicalPower: getAbilityModifier(scores.physicalPower),
    agility: getAbilityModifier(scores.agility),
    vitality: getAbilityModifier(scores.vitality),
    comprehension: getAbilityModifier(scores.comprehension),
    perception: getAbilityModifier(scores.perception),
    presence: getAbilityModifier(scores.presence),
  };
}
