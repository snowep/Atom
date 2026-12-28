export { calculateArmorClass } from "./armor-class";
export type { ArmorCategory, ArmorClassBreakdown, ArmorClassInput, ArmorProfile } from "./armor-class";
export { rollDamageExpression } from "./damage";
export type { DamageRollOptions, DamageRollResult } from "./damage";

export { consumeTurnResource, createTurnBudget, dash, spendMovement, startTurn } from "./action-economy";
export type { TurnBudget, TurnResource } from "./action-economy";

export { getWeaponDefinition, WEAPON_CATALOG, WEAPON_IDS } from "./weapons";
export type { WeaponDefinition, WeaponDamageType, WeaponId, WeaponAttackRecord } from "./weapons";
export { WeaponAttackRecordSchema } from "./weapons";
