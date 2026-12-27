import { z } from "zod";
import type { AbilityKey } from "@/game/character/types";
import { D20TestRecordSchema, type D20TestRecord } from "@/game/rules/d20/schema";
import { DiceRollRecordSchema } from "@/game/rules/dice/schema";
import type { DamageRollResult } from "./damage";

export const WEAPON_IDS = [
  "straight-sword",
  "spear",
  "wooden-staff",
  "shortbow",
] as const;

export type WeaponId = (typeof WEAPON_IDS)[number];
export type WeaponDamageType = "slashing" | "piercing" | "bludgeoning";

export type WeaponDefinition = {
  id: WeaponId;
  name: string;
  attackAbility: AbilityKey;
  proficiencyKey: string;
  damageExpression: string;
  damageType: WeaponDamageType;
  category: "melee" | "ranged";
};

/**
 * Atom's initial playable training-weapon catalogue.
 * These are provisional Atom starter values; full martial weapon balance and
 * two-handed/versatile properties are added with the equipment milestone.
 */
export const WEAPON_CATALOG: Record<WeaponId, WeaponDefinition> = {
  "straight-sword": {
    id: "straight-sword",
    name: "Straight Sword",
    attackAbility: "physicalPower",
    proficiencyKey: "straight-sword",
    damageExpression: "1d8",
    damageType: "slashing",
    category: "melee",
  },
  spear: {
    id: "spear",
    name: "Spear",
    attackAbility: "physicalPower",
    proficiencyKey: "spear",
    damageExpression: "1d6",
    damageType: "piercing",
    category: "melee",
  },
  "wooden-staff": {
    id: "wooden-staff",
    name: "Wooden Staff",
    attackAbility: "physicalPower",
    proficiencyKey: "wooden-staff",
    damageExpression: "1d6",
    damageType: "bludgeoning",
    category: "melee",
  },
  shortbow: {
    id: "shortbow",
    name: "Shortbow",
    attackAbility: "agility",
    proficiencyKey: "shortbow",
    damageExpression: "1d6",
    damageType: "piercing",
    category: "ranged",
  },
};

export function getWeaponDefinition(weaponId: WeaponId): WeaponDefinition {
  return WEAPON_CATALOG[weaponId];
}

const DamageRollResultSchema = z.object({
  sourceExpression: z.string().min(1).max(80),
  rolledExpression: z.string().min(1).max(80),
  critical: z.boolean(),
  roll: DiceRollRecordSchema,
}).strict();

export const WeaponAttackRecordSchema = z.object({
  id: z.string().uuid(),
  characterId: z.string().uuid(),
  weaponId: z.enum(WEAPON_IDS),
  weaponName: z.string().min(1).max(60),
  targetDefense: z.number().int().min(1).max(1_000_000),
  attack: D20TestRecordSchema,
  damage: DamageRollResultSchema.nullable(),
  createdAt: z.string().datetime(),
}).strict();

export type WeaponAttackRecord = {
  id: string;
  characterId: string;
  weaponId: WeaponId;
  weaponName: string;
  targetDefense: number;
  attack: D20TestRecord;
  damage: DamageRollResult | null;
  createdAt: string;
};
