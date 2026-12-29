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

  it("round-trips a deterministic generated matrix of valid dice expressions", () => {
    const sides = [3, 4, 6, 8, 10, 12, 20, 100] as const;

    for (let index = 1; index <= 160; index += 1) {
      const count = (index % 20) + 1;
      const dieSides = sides[index % sides.length]!;
      const modifier = (index % 41) - 20;
      const keepCount = Math.max(1, Math.floor(count / 2));
      const sign = modifier >= 0 ? "+" : "";
      const expression = `${count}d${dieSides}kh${keepCount}${sign}${modifier}`;
      const parsed = parseDiceExpression(expression);

      expect(parsed.terms[0]).toMatchObject({
        kind: "dice",
        count,
        sides: dieSides,
        keep: { mode: "highest", count: keepCount },
      });
      expect(parseDiceExpression(parsed.source)).toEqual(parsed);
    }
  });

  it("keeps the original trimmed expression for audit display", () => {
    const parsed = parseDiceExpression(" 2D6 + 3 ");
    expect(parsed.source).toBe("2D6 + 3");
  });
});
