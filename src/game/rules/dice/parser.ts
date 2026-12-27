import { SUPPORTED_DICE, type DiceExpressionTerm, type DieSides, type ParsedDiceExpression } from "./types";

const MAX_EXPRESSION_LENGTH = 80;
const MAX_TERMS = 20;
const MAX_DICE_PER_EXPRESSION = 100;
const MAX_MODIFIER = 1_000_000;
const TOKEN_PATTERN = /([+-]?)(?:(\d{1,3})d(\d{1,3})(?:k([hl])(\d{1,3}))?|([0-9]{1,6}))/gy;

export class DiceExpressionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiceExpressionError";
  }
}

/** Parses a restricted dice grammar; expression text is never evaluated as code. */
export function parseDiceExpression(expression: string): ParsedDiceExpression {
  if (typeof expression !== "string") {
    throw new DiceExpressionError("Dice expression must be a string.");
  }

  const source = expression.trim();
  if (source.length === 0 || source.length > MAX_EXPRESSION_LENGTH) {
    throw new DiceExpressionError("Dice expression must contain 1 to 80 characters.");
  }

  const compact = source.replace(/\s+/g, "").toLowerCase();
  const terms: DiceExpressionTerm[] = [];
  let position = 0;
  let totalDice = 0;

  while (position < compact.length) {
    TOKEN_PATTERN.lastIndex = position;
    const match = TOKEN_PATTERN.exec(compact);
    if (!match || match.index !== position) {
      throw new DiceExpressionError("Invalid dice expression near: " + compact.slice(position));
    }

    const signToken = match[1];
    if (position > 0 && signToken === "") {
      throw new DiceExpressionError("Each term after the first must use + or -.");
    }
    const sign: 1 | -1 = signToken === "-" ? -1 : 1;

    if (match[2] !== undefined) {
      const count = Number(match[2]);
      const sidesValue = Number(match[3]);
      const sides = SUPPORTED_DICE.find((value) => value === sidesValue);
      if (!sides) throw new DiceExpressionError("Unsupported die: d" + sidesValue + ".");
      if (!Number.isInteger(count) || count < 1) {
        throw new DiceExpressionError("Each dice term must roll at least one die.");
      }

      totalDice += count;
      if (totalDice > MAX_DICE_PER_EXPRESSION) {
        throw new DiceExpressionError("A dice expression cannot roll more than 100 dice.");
      }

      let keep: { mode: "highest" | "lowest"; count: number } | undefined;
      if (match[4] !== undefined) {
        const keepCount = Number(match[5]);
        if (!Number.isInteger(keepCount) || keepCount < 1 || keepCount > count) {
          throw new DiceExpressionError("Keep count must be between 1 and the dice count.");
        }
        keep = { mode: match[4] === "h" ? "highest" : "lowest", count: keepCount };
      }

      terms.push({ kind: "dice", sign, count, sides: sides as DieSides, ...(keep ? { keep } : {}) });
    } else {
      const value = Number(match[6]);
      if (!Number.isSafeInteger(value) || value < 0 || value > MAX_MODIFIER) {
        throw new DiceExpressionError("Flat modifiers must be between 0 and 1,000,000.");
      }
      terms.push({ kind: "modifier", sign, value });
    }

    if (terms.length > MAX_TERMS) {
      throw new DiceExpressionError("A dice expression cannot contain more than 20 terms.");
    }
    position = TOKEN_PATTERN.lastIndex;
  }

  if (terms.length === 0) throw new DiceExpressionError("Dice expression contains no terms.");
  return { source, terms };
}
