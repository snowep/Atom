import { DiceExpressionError, parseDiceExpression } from "@/game/rules/dice";
import { rollDiceExpression } from "@/game/rules/dice";
import type { DiceRollContext, DiceRollRecord } from "@/game/rules/dice/types";
import type { RandomSource } from "@/game/rules/dice/random";

export type DamageRollOptions = {
  critical?: boolean;
  randomSource?: RandomSource;
  context?: DiceRollContext;
};

export type DamageRollResult = {
  sourceExpression: string;
  rolledExpression: string;
  critical: boolean;
  roll: DiceRollRecord;
};

function signedTerm(sign: 1 | -1, value: string, isFirst: boolean): string {
  if (isFirst) return sign < 0 ? "-" + value : value;
  return (sign < 0 ? "-" : "+") + value;
}

/**
 * Rolls an attack's damage expression. On a critical hit, every damage die is
 * rolled twice; flat modifiers are still applied only once.
 */
export function rollDamageExpression(
  expression: string,
  options: DamageRollOptions = {},
): DamageRollResult {
  const parsed = parseDiceExpression(expression);
  const critical = options.critical ?? false;

  if (critical && parsed.terms.some((term) => term.kind === "dice" && term.keep !== undefined)) {
    throw new DiceExpressionError("Critical damage expressions cannot contain keep-high or keep-low rules.");
  }

  const rolledExpression = parsed.terms.map((term, index) => {
    if (term.kind === "modifier") {
      return signedTerm(term.sign, String(term.value), index === 0);
    }

    const count = term.count * (critical ? 2 : 1);
    const keep = term.keep
      ? "k" + (term.keep.mode === "highest" ? "h" : "l") + String(term.keep.count)
      : "";
    return signedTerm(term.sign, String(count) + "d" + String(term.sides) + keep, index === 0);
  }).join("");

  const roll = rollDiceExpression(rolledExpression, {
    ...(options.randomSource ? { randomSource: options.randomSource } : {}),
    ...(options.context ? { context: options.context } : {}),
  });

  return {
    sourceExpression: parsed.source,
    rolledExpression,
    critical,
    roll,
  };
}
