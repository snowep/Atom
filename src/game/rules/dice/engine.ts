import { randomUUID } from "node:crypto";
import { CryptoRandomSource, drawInt, type RandomSource } from "./random";
import { parseDiceExpression } from "./parser";
import type { D20CheckMode, DiceRollContext, DiceRollRecord, DiceRollTermResult, DieResult, DieSides } from "./types";

export const DICE_ENGINE_VERSION = "1" as const;
type RollOptions = { randomSource?: RandomSource; context?: DiceRollContext };

function rollOneDie(sides: DieSides, randomSource: RandomSource): DieResult {
  if (sides === 100) {
    const tens = drawInt(randomSource, 0, 10);
    const units = drawInt(randomSource, 0, 10);
    const face = tens === 0 && units === 0 ? 100 : tens * 10 + units;
    return { sides, face, rawFaces: [tens, units], kept: true };
  }
  if (sides === 3) {
    const rawFace = drawInt(randomSource, 1, 7);
    return { sides, face: Math.ceil(rawFace / 2), rawFaces: [rawFace], kept: true };
  }
  return { sides, face: drawInt(randomSource, 1, sides + 1), rawFaces: [], kept: true };
}

function applyKeepRule(
  dice: DieResult[],
  keep: { mode: "highest" | "lowest"; count: number } | undefined,
): DieResult[] {
  if (!keep) return dice;
  const ranked = dice.map((die, index) => ({ die, index }));
  ranked.sort((left, right) => {
    const difference = left.die.face - right.die.face;
    if (difference === 0) return left.index - right.index;
    return keep.mode === "highest" ? -difference : difference;
  });
  const keptIndexes = new Set(ranked.slice(0, keep.count).map((entry) => entry.index));
  return dice.map((die, index) => ({ ...die, kept: keptIndexes.has(index) }));
}

export function rollDiceExpression(expression: string, options: RollOptions = {}): DiceRollRecord {
  const parsed = parseDiceExpression(expression);
  const randomSource = options.randomSource ?? new CryptoRandomSource();
  const results: DiceRollTermResult[] = [];
  let total = 0;

  for (const term of parsed.terms) {
    if (term.kind === "modifier") {
      const signedValue = term.sign * term.value;
      results.push({ kind: "modifier", sign: term.sign, value: term.value, signedValue });
      total += signedValue;
      continue;
    }

    const rolled = Array.from({ length: term.count }, () => rollOneDie(term.sides, randomSource));
    const dice = applyKeepRule(rolled, term.keep);
    const subtotal = dice.reduce((sum, die) => sum + (die.kept ? die.face : 0), 0);
    const signedSubtotal = term.sign * subtotal;
    results.push({
      kind: "dice",
      sign: term.sign,
      count: term.count,
      sides: term.sides,
      ...(term.keep ? { keep: term.keep } : {}),
      dice,
      subtotal,
      signedSubtotal,
    });
    total += signedSubtotal;
  }

  return {
    id: randomUUID(),
    expression: parsed.source,
    rulesVersion: DICE_ENGINE_VERSION,
    createdAt: new Date().toISOString(),
    ...(options.context ? { context: options.context } : {}),
    terms: results,
    total,
  };
}

/** Advantage/disadvantage is a two-d20 keep-high/keep-low procedure. */
export function rollD20Check(mode: D20CheckMode = "normal", options: RollOptions = {}): DiceRollRecord {
  const expression = mode === "normal" ? "1d20" : mode === "advantage" ? "2d20kh1" : "2d20kl1";
  return { ...rollDiceExpression(expression, options), checkMode: mode };
}
