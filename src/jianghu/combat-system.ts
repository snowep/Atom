import {
  abilityModifier,
  calculateArmorClass,
  orderInitiative,
  resolveAttackRoll,
  rollAttackDamage,
  rollInitiative,
  type RollMode,
} from "./tabletop-rules";

export type CombatAbility = "strength" | "dexterity";
export type WeaponProfile = {
  id: string;
  damageDice: string;
  ability: CombatAbility;
  finesse?: boolean;
};

export const WEAPON_PROFILES: Readonly<Record<string, WeaponProfile>> = {
  "wooden-sword": { id: "wooden-sword", damageDice: "1d6", ability: "strength" },
  "iron-sword": { id: "iron-sword", damageDice: "1d8", ability: "strength" },
  "bamboo-spear": { id: "bamboo-spear", damageDice: "1d8", ability: "strength" },
  "iron-staff": { id: "iron-staff", damageDice: "1d6", ability: "strength" },
};

export type CombatantInitiative = {
  id: string;
  initiative: number;
  dexterity: number;
  roll: number;
  modifier: number;
  nextSeed: number;
};

export function resolveInitiative(input: {
  seed: number;
  combatants: readonly { id: string; dexterityScore: number; bonus?: number }[];
}): { order: string[]; rolls: CombatantInitiative[]; nextSeed: number } {
  if (input.combatants.length < 2) throw new Error("An encounter needs at least two combatants.");
  let seed = input.seed;
  const rolls = input.combatants.map((combatant) => {
    const result = rollInitiative(seed, abilityModifier(combatant.dexterityScore), combatant.bonus ?? 0);
    seed = result.nextSeed;
    return {
      id: combatant.id,
      initiative: result.total,
      dexterity: combatant.dexterityScore,
      roll: result.selected,
      modifier: result.modifier,
      nextSeed: result.nextSeed,
    };
  });
  const order = orderInitiative(rolls).map((combatant) => combatant.id);
  return { order, rolls, nextSeed: seed };
}

export function resolveWeaponStrike(input: {
  seed: number;
  attackModifier: number;
  targetArmorClass: number;
  damageDice: string;
  damageModifier?: number;
  mode?: RollMode;
}): {
  hit: boolean;
  criticalHit: boolean;
  attack: ReturnType<typeof resolveAttackRoll>;
  damage: number;
  damageRolls: number[];
  nextSeed: number;
} {
  const attack = resolveAttackRoll({
    seed: input.seed,
    attackModifier: input.attackModifier,
    targetArmorClass: input.targetArmorClass,
    mode: input.mode,
  });
  if (!attack.hit) {
    return { hit: false, criticalHit: false, attack, damage: 0, damageRolls: [], nextSeed: attack.nextSeed };
  }
  const damage = rollAttackDamage(
    attack.nextSeed,
    input.damageDice + (input.damageModifier ? (input.damageModifier > 0 ? "+" : "") + input.damageModifier : ""),
    attack.criticalHit,
  );
  return {
    hit: true,
    criticalHit: attack.criticalHit,
    attack,
    damage: damage.total,
    damageRolls: damage.rolls,
    nextSeed: damage.nextSeed,
  };
}

export function calculateCombatArmorClass(input: {
  dexterityScore: number;
  armorBonus?: number;
  techniqueBonus?: number;
  conditionPenalty?: number;
}): number {
  return calculateArmorClass({
    dexterityScore: input.dexterityScore,
    baseArmorClass: 10,
    otherBonus: (input.armorBonus ?? 0) + (input.techniqueBonus ?? 0) - (input.conditionPenalty ?? 0),
  });
}

export type CombatTurnState = {
  actionAvailable: boolean;
  bonusActionAvailable: boolean;
  reactionAvailable: boolean;
  movementRemaining: number;
};
