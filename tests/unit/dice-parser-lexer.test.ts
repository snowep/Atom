import { describe, expect, it } from "vitest";
import { DiceExpressionError, parseDiceExpression } from "@/game/rules/dice";

describe("dice expression lexer", () => {
  it("recognizes explicit tokens while allowing whitespace between grammar tokens", () => {
    const parsed = parseDiceExpression(" 2 D 6 K H 1 + 3 ");
    expect(parsed.terms).toEqual([
      { kind: "dice", sign: 1, count: 2, sides: 6, keep: { mode: "highest", count: 1 } },
      { kind: "modifier", sign: 1, value: 3 },
    ]);
  });

  it("rejects adjacent terms without an operator rather than merging their digits", () => {
    expect(() => parseDiceExpression("1d6 2d6")).toThrow(DiceExpressionError);
    expect(() => parseDiceExpression("1 2d6")).toThrow(DiceExpressionError);
  });

  it("rejects unknown characters at the lexical boundary", () => {
    for (const expression of ["1d6e2", "1d6.5", "1d6@2", "1d6kx1", "1d6_2"]) {
      expect(() => parseDiceExpression(expression), expression).toThrow(DiceExpressionError);
    }
  });

  it("rejects incomplete or malformed keep tokens", () => {
    for (const expression of ["1d6k", "1d6k1", "1d6kh", "1d6kh0", "1d6kl2"]) {
      expect(() => parseDiceExpression(expression), expression).toThrow(DiceExpressionError);
    }
  });

  it("keeps the original trimmed expression for audit display", () => {
    const parsed = parseDiceExpression(" 2D6 + 3 ");
    expect(parsed.source).toBe("2D6 + 3");
  });
});
