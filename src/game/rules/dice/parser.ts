import { SUPPORTED_DICE, type DiceExpressionTerm, type DieSides, type ParsedDiceExpression } from "./types";

const MAX_EXPRESSION_LENGTH = 80;
const MAX_TERMS = 20;
const MAX_DICE_PER_EXPRESSION = 100;
const MAX_MODIFIER = 1_000_000;

type TokenKind = "number" | "plus" | "minus" | "d" | "k" | "h" | "l";
type Token = { kind: TokenKind; value: string; position: number };

export class DiceExpressionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiceExpressionError";
  }
}

/** Tokenizes the restricted dice grammar without evaluating or normalizing away token boundaries. */
function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let position = 0;

  while (position < source.length) {
    const character = source[position] ?? "";

    if (/\s/.test(character)) {
      position += 1;
      continue;
    }

    if (character >= "0" && character <= "9") {
      const start = position;
      while (position < source.length) {
        const digit = source[position] ?? "";
        if (digit < "0" || digit > "9") break;
        position += 1;
      }
      tokens.push({ kind: "number", value: source.slice(start, position), position: start });
      continue;
    }

    const lower = character.toLowerCase();
    const kind: TokenKind | undefined =
      lower === "+" ? "plus" :
      lower === "-" ? "minus" :
      lower === "d" ? "d" :
      lower === "k" ? "k" :
      lower === "h" ? "h" :
      lower === "l" ? "l" :
      undefined;

    if (!kind) {
      throw new DiceExpressionError("Invalid dice expression near: " + source.slice(position));
    }

    tokens.push({ kind, value: lower, position });
    position += 1;
  }

  return tokens;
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

  const tokens = tokenize(source);
  const terms: DiceExpressionTerm[] = [];
  let cursor = 0;
  let totalDice = 0;

  const peek = (): Token | undefined => tokens[cursor];
  const consume = (): Token => {
    const token = peek();
    if (!token) throw new DiceExpressionError("Unexpected end of dice expression.");
    cursor += 1;
    return token;
  };
  const expect = (kind: TokenKind, message: string): Token => {
    const token = peek();
    if (!token || token.kind !== kind) {
      throw new DiceExpressionError(message);
    }
    return consume();
  };

  while (cursor < tokens.length) {
    let sign: 1 | -1 = 1;
    const signToken = peek();

    if (signToken?.kind === "plus" || signToken?.kind === "minus") {
      consume();
      sign = signToken.kind === "minus" ? -1 : 1;
    } else if (terms.length > 0) {
      throw new DiceExpressionError("Each term after the first must use + or -.");
    }

    const amountToken = expect("number", "Expected a dice count or flat modifier.");
    const amount = Number(amountToken.value);
    const next = peek();

    if (next?.kind === "d") {
      consume();
      if (!Number.isSafeInteger(amount) || amount < 1) {
        throw new DiceExpressionError("Each dice term must roll at least one die.");
      }

      const sidesToken = expect("number", "Expected a die size after d.");
      const sidesValue = Number(sidesToken.value);
      const sides = SUPPORTED_DICE.find((value) => value === sidesValue);
      if (!sides) throw new DiceExpressionError("Unsupported die: d" + sidesValue + ".");

      totalDice += amount;
      if (totalDice > MAX_DICE_PER_EXPRESSION) {
        throw new DiceExpressionError("A dice expression cannot roll more than 100 dice.");
      }

      let keep: { mode: "highest" | "lowest"; count: number } | undefined;
      if (peek()?.kind === "k") {
        consume();
        const modeToken = consume();
        if (modeToken.kind !== "h" && modeToken.kind !== "l") {
          throw new DiceExpressionError("Keep modifier must be kh or kl.");
        }
        const keepToken = expect("number", "Expected a count after the keep modifier.");
        const keepCount = Number(keepToken.value);
        if (!Number.isSafeInteger(keepCount) || keepCount < 1 || keepCount > amount) {
          throw new DiceExpressionError("Keep count must be between 1 and the dice count.");
        }
        keep = { mode: modeToken.kind === "h" ? "highest" : "lowest", count: keepCount };
      }

      terms.push({ kind: "dice", sign, count: amount, sides: sides as DieSides, ...(keep ? { keep } : {}) });
    } else {
      if (!Number.isSafeInteger(amount) || amount < 0 || amount > MAX_MODIFIER) {
        throw new DiceExpressionError("Flat modifiers must be between 0 and 1,000,000.");
      }
      terms.push({ kind: "modifier", sign, value: amount });
    }

    if (terms.length > MAX_TERMS) {
      throw new DiceExpressionError("A dice expression cannot contain more than 20 terms.");
    }

    const trailing = peek();
    if (trailing && trailing.kind !== "plus" && trailing.kind !== "minus") {
      throw new DiceExpressionError("Invalid token near: " + source.slice(trailing.position));
    }
  }

  if (terms.length === 0) throw new DiceExpressionError("Dice expression contains no terms.");
  return { source, terms };
}
