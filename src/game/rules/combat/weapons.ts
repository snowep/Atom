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
export type WeaponProperty = "ammunition" | "finesse" | "heavy" | "light" | "loading" | "reach" | "thrown" | "two-handed" | "versatile";
export type WeaponGrip = "one-handed" | "two-handed";
export type WeaponAttackMode = "melee" | "ranged";
export type WeaponRange = { normal: number; long: number };

export type WeaponDefinition = {
  id: WeaponId;
  name: string;
  attackAbility: AbilityKey;
  proficiencyKey: string;
  damageExpression: string;
  damageType: WeaponDamageType;
  category: "melee" | "ranged";
  properties: readonly WeaponProperty[];
  range: WeaponRange;
  thrownRange?: WeaponRange;
  versatileDamageExpression?: string;
};

export const WEAPON_CATALOG: Record<WeaponId, WeaponDefinition> = {
  "straight-sword": {
    id: "straight-sword",
    name: "Straight Sword",
    attackAbility: "physicalPower",
    proficiencyKey: "straight-sword",
    damageExpression: "1d8",
    damageType: "slashing",
    category: "melee",
    properties: ["versatile"],
    range: { normal: 5, long: 5 },
    versatileDamageExpression: "1d10",
  },
  spear: {
    id: "spear",
    name: "Spear",
    attackAbility: "physicalPower",
    proficiencyKey: "spear",
    damageExpression: "1d6",
    damageType: "piercing",
    category: "melee",
    properties: ["thrown", "versatile"],
    range: { normal: 5, long: 5 },
    thrownRange: { normal: 20, long: 60 },
    versatileDamageExpression: "1d8",
  },
  "wooden-staff": {
    id: "wooden-staff",
    name: "Wooden Staff",
    attackAbility: "physicalPower",
    proficiencyKey: "wooden-staff",
    damageExpression: "1d6",
    damageType: "bludgeoning",
    category: "melee",
    properties: ["versatile"],
    range: { normal: 5, long: 5 },
    versatileDamageExpression: "1d8",
  },
  shortbow: {
    id: "shortbow",
    name: "Shortbow",
    attackAbility: "agility",
    proficiencyKey: "shortbow",
    damageExpression: "1d6",
    damageType: "piercing",
    category: "ranged",
    properties: ["ammunition", "two-handed"],
    range: { normal: 80, long: 320 },
  },
};

export function getWeaponDefinition(weaponId: WeaponId): WeaponDefinition {
  return WEAPON_CATALOG[weaponId];
}

export class InvalidWeaponGripError extends RangeError {
  constructor(message = "The selected grip is not valid for this weapon.") {
    super(message);
    this.name = "InvalidWeaponGripError";
  }
}

export class WeaponOutOfRangeError extends RangeError {
  constructor(message = "The target is beyond this weapon's maximum range.") {
    super(message);
    this.name = "WeaponOutOfRangeError";
  }
}

export function resolveWeaponAttackProfile(
  weapon: WeaponDefinition,
  grip: WeaponGrip = "one-handed",
  targetDistance = 5,
): { grip: WeaponGrip; attackMode: WeaponAttackMode; damageExpression: string; rangeDisadvantage: boolean } {
  if (!Number.isSafeInteger(targetDistance) || targetDistance < 0 || targetDistance > 100_000) {
    throw new RangeError("Target distance must be a whole number between 0 and 100,000 feet.");
  }
  const isTwoHanded = weapon.properties.includes("two-handed");
  const isVersatile = weapon.properties.includes("versatile");
  if (isTwoHanded && grip !== "two-handed") {
    throw new InvalidWeaponGripError("This weapon requires a two-handed grip.");
  }
  if (!isTwoHanded && !isVersatile && grip !== "one-handed") {
    throw new InvalidWeaponGripError("This weapon cannot be used with a two-handed grip.");
  }
  const damageExpression = isVersatile && grip === "two-handed"
    ? weapon.versatileDamageExpression!
    : weapon.damageExpression;

  if (weapon.category === "ranged") {
    if (targetDistance > weapon.range.long) throw new WeaponOutOfRangeError();
    return {
      grip,
      attackMode: "ranged",
      damageExpression,
      rangeDisadvantage: targetDistance > weapon.range.normal,
    };
  }

  if (targetDistance <= weapon.range.normal) {
    return { grip, attackMode: "melee", damageExpression, rangeDisadvantage: false };
  }
  if (!weapon.properties.includes("thrown") || !weapon.thrownRange) {
    throw new WeaponOutOfRangeError("This melee weapon cannot reach a target at that distance.");
  }
  if (targetDistance > weapon.thrownRange.long) throw new WeaponOutOfRangeError();
  return {
    grip,
    attackMode: "ranged",
    damageExpression: weapon.damageExpression,
    rangeDisadvantage: targetDistance > weapon.thrownRange.normal,
  };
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
  grip: z.enum(["one-handed", "two-handed"]).optional(),
  attackMode: z.enum(["melee", "ranged"]).optional(),
  targetDistance: z.number().int().min(0).max(100_000).optional(),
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
  grip?: WeaponGrip;
  attackMode?: WeaponAttackMode;
  targetDistance?: number;
  createdAt: string;
};
