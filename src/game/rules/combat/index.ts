export { calculateArmorClass } from "./armor-class";
export type { ArmorCategory, ArmorClassBreakdown, ArmorClassInput, ArmorProfile } from "./armor-class";
export { rollDamageExpression } from "./damage";
export type { DamageRollOptions, DamageRollResult } from "./damage";

export { consumeTurnResource, createTurnBudget, dash, spendMovement, startTurn } from "./action-economy";
export type { TurnBudget, TurnResource } from "./action-economy";
