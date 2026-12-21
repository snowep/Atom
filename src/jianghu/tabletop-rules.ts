/**
 * Tabletop-style resolution rules for Atom's deterministic wuxia RPG.
 *
 * The rules layer is deliberately data-driven and independent of UI rendering.
 * A caller supplies the authoritative seed and persists the returned seed with
 * the character/world event so multiplayer replay produces identical results.
 */

export type Ability = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";
export type AbilityScores = Record<Ability, number>;
export type Skill =
  | "acrobatics" | "animal-handling" | "arcana" | "athletics" | "deception"
  | "history" | "insight" | "intimidation" | "investigation" | "medicine"
  | "nature" | "perception" | "performance" | "persuasion" | "religion"
  | "sleight-of-hand" | "stealth" | "survival";
export type RollMode = "normal" | "advantage" | "disadvantage";

/** Any source of advantage cancels any source of disadvantage; repeated sources never stack. */
export function combineRollModes(sources: readonly RollMode[]): RollMode {
  const hasAdvantage = sources.includes("advantage");
  const hasDisadvantage = sources.includes("disadvantage");
  if (hasAdvantage === hasDisadvantage) return "normal";
  return hasAdvantage ? "advantage" : "disadvantage";
}
export type DieRoll = { faces: 20; value: number };
export type D20Result = {
  dice: DieRoll[];
  selected: number;
  mode: RollMode;
  nextSeed: number;
};
export type CheckResult = D20Result & {
  modifier: number;
  total: number;
  difficultyClass: number;
  success: boolean;
  critical: "none" | "natural-20" | "natural-1";
};

export const SKILL_ABILITY: Record<Skill, Ability> = {
  acrobatics: "dexterity",
  "animal-handling": "wisdom",
  arcana: "intelligence",
  athletics: "strength",
  deception: "charisma",
  history: "intelligence",
  insight: "wisdom",
  intimidation: "charisma",
  investigation: "intelligence",
  medicine: "wisdom",
  nature: "intelligence",
  perception: "wisdom",
  performance: "charisma",
  persuasion: "charisma",
  religion: "intelligence",
  "sleight-of-hand": "dexterity",
  stealth: "dexterity",
  survival: "wisdom",
};

export const TABLETOP_SKILLS: readonly Skill[] = Object.keys(SKILL_ABILITY) as Skill[];

export function abilityModifier(score: number): number {
  if (!Number.isInteger(score) || score < 1 || score > 30) {
    throw new Error("Ability score must be an integer between 1 and 30.");
  }
  return Math.floor((score - 10) / 2);
}

export function proficiencyBonus(level: number): number {
  if (!Number.isInteger(level) || level < 1 || level > 20) {
    throw new Error("Character level must be an integer between 1 and 20.");
  }
  return 2 + Math.floor((level - 1) / 4);
}

function nextRandom(seed: number): number {
  if (!Number.isSafeInteger(seed) || seed < 1 || seed >= 2_147_483_647) {
    throw new Error("Seed must be a positive integer below 2147483647.");
  }
  return (seed * 48_271) % 2_147_483_647;
}

export function rollD20(seed: number, mode: RollMode = "normal"): D20Result {
  const count = mode === "normal" ? 1 : 2;
  const dice: DieRoll[] = [];
  let nextSeedValue = seed;
  for (let index = 0; index < count; index += 1) {
    nextSeedValue = nextRandom(nextSeedValue);
    dice.push({ faces: 20, value: (nextSeedValue % 20) + 1 });
  }
  const values = dice.map((die) => die.value);
  const selected = mode === "advantage" ? Math.max(...values)
    : mode === "disadvantage" ? Math.min(...values)
      : values[0];
  return { dice, selected, mode, nextSeed: nextSeedValue };
}

function resolveCheck(
  roll: D20Result,
  modifier: number,
  difficultyClass: number,
): CheckResult {
  if (!Number.isInteger(modifier)) throw new Error("Check modifier must be an integer.");
  if (!Number.isInteger(difficultyClass) || difficultyClass < 0 || difficultyClass > 100) {
    throw new Error("Difficulty class must be an integer between 0 and 100.");
  }
  const total = roll.selected + modifier;
  const critical = roll.selected === 20 ? "natural-20" : roll.selected === 1 ? "natural-1" : "none";
  // In D&D-style ability checks and saving throws, a natural 20 or 1 is not
  // an automatic success/failure. The total is compared to the DC as written.
  return { ...roll, modifier, total, difficultyClass, success: total >= difficultyClass, critical };
}

export function resolveAbilityCheck(input: {
  seed: number;
  scores: AbilityScores;
  ability: Ability;
  difficultyClass: number;
  mode?: RollMode;
  bonus?: number;
}): CheckResult {
  const roll = rollD20(input.seed, input.mode);
  return resolveCheck(roll, abilityModifier(input.scores[input.ability]) + (input.bonus ?? 0), input.difficultyClass);
}

export function resolveSkillCheck(input: {
  seed: number;
  scores: AbilityScores;
  skill: Skill;
  difficultyClass: number;
  characterLevel: number;
  proficient?: boolean;
  expertise?: boolean;
  mode?: RollMode;
  bonus?: number;
}): CheckResult {
  if (input.expertise && !input.proficient) {
    throw new Error("Expertise requires proficiency in the skill.");
  }
  const trainedBonus = input.proficient
    ? proficiencyBonus(input.characterLevel) * (input.expertise ? 2 : 1)
    : 0;
  const roll = rollD20(input.seed, input.mode);
  const ability = SKILL_ABILITY[input.skill];
  return resolveCheck(
    roll,
    abilityModifier(input.scores[ability]) + trainedBonus + (input.bonus ?? 0),
    input.difficultyClass,
  );
}

export function resolveSavingThrow(input: {
  seed: number;
  scores: AbilityScores;
  ability: Ability;
  difficultyClass: number;
  characterLevel: number;
  proficient?: boolean;
  mode?: RollMode;
  bonus?: number;
}): CheckResult {
  const saveProficiency = input.proficient ? proficiencyBonus(input.characterLevel) : 0;
  const roll = rollD20(input.seed, input.mode);
  return resolveCheck(
    roll,
    abilityModifier(input.scores[input.ability]) + saveProficiency + (input.bonus ?? 0),
    input.difficultyClass,
  );
}

export type AttackResult = CheckResult & {
  targetArmorClass: number;
  hit: boolean;
  criticalHit: boolean;
};

export function resolveAttackRoll(input: {
  seed: number;
  attackModifier: number;
  targetArmorClass: number;
  mode?: RollMode;
  bonus?: number;
}): AttackResult {
  if (!Number.isInteger(input.targetArmorClass) || input.targetArmorClass < 0 || input.targetArmorClass > 100) {
    throw new Error("Armor class must be an integer between 0 and 100.");
  }
  const roll = rollD20(input.seed, input.mode);
  const result = resolveCheck(roll, input.attackModifier + (input.bonus ?? 0), input.targetArmorClass);
  const criticalHit = result.selected === 20;
  const hit = criticalHit || (result.selected !== 1 && result.total >= input.targetArmorClass);
  return { ...result, targetArmorClass: input.targetArmorClass, hit, criticalHit };
}

export function rollDamage(seed: number, expression: string): { rolls: number[]; modifier: number; total: number; nextSeed: number } {
  const match = /^(\d{1,2})d(\d{1,2})([+-]\d{1,3})?$/.exec(expression.trim());
  if (!match) throw new Error("Damage must use a dice expression such as 2d6+3.");
  const count = Number(match[1]);
  const faces = Number(match[2]);
  const modifier = Number(match[3] ?? 0);
  if (count < 1 || count > 20 || faces < 2 || faces > 100) {
    throw new Error("Damage dice must contain 1–20 dice with 2–100 faces each.");
  }
  let nextSeedValue = seed;
  const rolls: number[] = [];
  for (let index = 0; index < count; index += 1) {
    nextSeedValue = nextRandom(nextSeedValue);
    rolls.push((nextSeedValue % faces) + 1);
  }
  return { rolls, modifier, total: Math.max(0, rolls.reduce((sum, value) => sum + value, modifier)), nextSeed: nextSeedValue };
}

export type InitiativeCombatant = { id: string; initiative: number; dexterity: number };
export function orderInitiative<T extends InitiativeCombatant>(combatants: readonly T[]): T[] {
  const ids = new Set<string>();
  for (const combatant of combatants) {
    if (!combatant.id.trim() || ids.has(combatant.id)) throw new Error("Combatant IDs must be non-empty and unique.");
    if (!Number.isInteger(combatant.initiative) || !Number.isInteger(combatant.dexterity)) {
      throw new Error("Initiative and dexterity must be integers.");
    }
    ids.add(combatant.id);
  }
  return [...combatants].sort((left, right) =>
    right.initiative - left.initiative
    || right.dexterity - left.dexterity
    || left.id.localeCompare(right.id),
  );
}

export type TurnBudget = {
  actionAvailable: boolean;
  bonusActionAvailable: boolean;
  reactionAvailable: boolean;
  movementRemaining: number;
};

export function startTurnBudget(speed = 30): TurnBudget {
  if (!Number.isInteger(speed) || speed < 0 || speed > 120) throw new Error("Movement speed must be between 0 and 120 feet.");
  return { actionAvailable: true, bonusActionAvailable: true, reactionAvailable: true, movementRemaining: speed };
}

export function spendTurnResource(
  budget: TurnBudget,
  resource: "action" | "bonus-action" | "reaction" | "movement",
  movementFeet = 0,
): { budget: TurnBudget; ok: boolean; message: string } {
  const next = { ...budget };
  if (resource === "movement") {
    if (!Number.isInteger(movementFeet) || movementFeet < 1) return { budget, ok: false, message: "Movement cost must be a positive whole number of feet." };
    if (next.movementRemaining < movementFeet) return { budget, ok: false, message: "Not enough movement remains this turn." };
    next.movementRemaining -= movementFeet;
    return { budget: next, ok: true, message: `${movementFeet} feet of movement used.` };
  }
  const key = resource === "bonus-action" ? "bonusActionAvailable"
    : resource === "reaction" ? "reactionAvailable" : "actionAvailable";
  if (!next[key]) return { budget, ok: false, message: `The ${resource} has already been used.` };
  next[key] = false;
  return { budget: next, ok: true, message: `${resource} used.` };
}


/** Roll damage for an attack. Critical hits double damage dice, never flat modifiers. */
export function rollAttackDamage(
  seed: number,
  expression: string,
  criticalHit = false,
): { rolls: number[]; modifier: number; total: number; nextSeed: number; criticalHit: boolean } {
  const match = /^(\\d{1,2})d(\\d{1,2})([+-]\\d{1,3})?$/.exec(expression.trim());
  if (!match) throw new Error("Damage must use a dice expression such as 2d6+3.");
  const count = Number(match[1]);
  const faces = Number(match[2]);
  const modifier = Number(match[3] ?? 0);
  if (count < 1 || count > 20 || faces < 2 || faces > 100) {
    throw new Error("Damage dice must contain 1–20 dice with 2–100 faces each.");
  }

  const diceExpression = `${count}d${faces}`;
  const first = rollDamage(seed, diceExpression);
  const second = criticalHit ? rollDamage(first.nextSeed, diceExpression) : null;
  const rolls = second ? [...first.rolls, ...second.rolls] : first.rolls;
  return {
    rolls,
    modifier,
    total: Math.max(0, rolls.reduce((sum, value) => sum + value, modifier)),
    nextSeed: second?.nextSeed ?? first.nextSeed,
    criticalHit,
  };
}

/**
 * Calculate AC using one selected base formula. By default this is the
 * unarmored formula (10 + Dexterity modifier). Armor can supply a different
 * base and a maximum Dexterity contribution; null means no Dexterity bonus.
 */
export function calculateArmorClass(input: {
  dexterityScore: number;
  baseArmorClass?: number;
  maxDexterityModifier?: number | null;
  shieldBonus?: number;
  otherBonus?: number;
}): number {
  const dexterityModifier = abilityModifier(input.dexterityScore);
  const baseArmorClass = input.baseArmorClass ?? 10;
  const shieldBonus = input.shieldBonus ?? 0;
  const otherBonus = input.otherBonus ?? 0;
  if (!Number.isInteger(baseArmorClass) || baseArmorClass < 0 || baseArmorClass > 100) {
    throw new Error("Base armor class must be an integer between 0 and 100.");
  }
  if (input.maxDexterityModifier !== undefined && input.maxDexterityModifier !== null
    && (!Number.isInteger(input.maxDexterityModifier) || input.maxDexterityModifier < 0 || input.maxDexterityModifier > 20)) {
    throw new Error("Maximum Dexterity modifier must be an integer between 0 and 20.");
  }
  if (![shieldBonus, otherBonus].every(Number.isInteger)) {
    throw new Error("Armor class bonuses must be integers.");
  }
  const dexterityContribution = input.maxDexterityModifier === null ? 0
    : input.maxDexterityModifier === undefined ? dexterityModifier
      : Math.min(dexterityModifier, input.maxDexterityModifier);
  return baseArmorClass + dexterityContribution + shieldBonus + otherBonus;
}

/** Roll initiative with the character's Dexterity modifier and any authored bonus. */
export function rollInitiative(
  seed: number,
  dexterityModifier: number,
  bonus = 0,
): D20Result & { modifier: number; total: number } {
  if (!Number.isInteger(dexterityModifier) || !Number.isInteger(bonus)) {
    throw new Error("Initiative modifiers must be integers.");
  }
  const roll = rollD20(seed);
  const modifier = dexterityModifier + bonus;
  return { ...roll, modifier, total: roll.selected + modifier };
}

export type DeathSaveStatus = "dying" | "stable" | "dead" | "conscious";
export type DeathSaveResult = {
  roll: number;
  successes: number;
  failures: number;
  status: DeathSaveStatus;
  hitPointsGained: 0 | 1;
  nextSeed: number;
};

/** SRD death saves: 10+ succeeds, 1 causes two failures, and 20 restores 1 HP. */
export function resolveDeathSavingThrow(
  seed: number,
  successes = 0,
  failures = 0,
): DeathSaveResult {
  if (![successes, failures].every(value => Number.isInteger(value) && value >= 0 && value <= 2)) {
    throw new Error("Death save successes and failures must each be between 0 and 2.");
  }
  const roll = rollD20(seed);
  if (roll.selected === 20) {
    return { roll: 20, successes: 0, failures: 0, status: "conscious", hitPointsGained: 1, nextSeed: roll.nextSeed };
  }

  let nextSuccesses = successes;
  let nextFailures = failures;
  if (roll.selected === 1) nextFailures += 2;
  else if (roll.selected >= 10) nextSuccesses += 1;
  else nextFailures += 1;

  if (nextFailures >= 3) {
    return { roll: roll.selected, successes: nextSuccesses, failures: nextFailures, status: "dead", hitPointsGained: 0, nextSeed: roll.nextSeed };
  }
  if (nextSuccesses >= 3) {
    return { roll: roll.selected, successes: 0, failures: 0, status: "stable", hitPointsGained: 0, nextSeed: roll.nextSeed };
  }
  return {
    roll: roll.selected,
    successes: nextSuccesses,
    failures: nextFailures,
    status: "dying",
    hitPointsGained: 0,
    nextSeed: roll.nextSeed,
  };
}

/** Damage suffered while already at 0 HP causes one failure, or two on a critical hit. */
export function resolveDamageWhileDying(input: {
  successes: number;
  failures: number;
  damage: number;
  hitPointMaximum: number;
  criticalHit?: boolean;
}): { successes: number; failures: number; status: "dying" | "dead" } {
  if (![input.successes, input.failures].every(value => Number.isInteger(value) && value >= 0 && value <= 2)) {
    throw new Error("Death save successes and failures must each be between 0 and 2.");
  }
  if (!Number.isInteger(input.damage) || input.damage < 1) {
    throw new Error("Damage must be a positive whole number.");
  }
  if (!Number.isInteger(input.hitPointMaximum) || input.hitPointMaximum < 1) {
    throw new Error("Hit point maximum must be a positive whole number.");
  }
  if (input.damage >= input.hitPointMaximum) {
    return { successes: input.successes, failures: input.failures, status: "dead" };
  }
  const failures = input.failures + (input.criticalHit ? 2 : 1);
  return { successes: input.successes, failures, status: failures >= 3 ? "dead" : "dying" };
}
