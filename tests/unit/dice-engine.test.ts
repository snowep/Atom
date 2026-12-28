import { describe, expect, it } from "vitest";
import { DiceExpressionError, parseDiceExpression, rollD20Check, rollDiceExpression } from "@/game/rules/dice";
import { SeededRandomSource } from "@/game/rules/dice";
import type { RandomSource } from "@/game/rules/dice";

class SequenceRandomSource implements RandomSource {
  constructor(private readonly values: number[]) {}

  nextInt(minInclusive: number, maxExclusive: number): number {
    const value = this.values.shift();
    if (value === undefined) throw new Error("Test random sequence is exhausted.");
    if (value < minInclusive || value >= maxExclusive) {
      throw new Error("Test value " + value + " is outside [" + minInclusive + ", " + maxExclusive + ").");
    }
    return value;
  }
}

describe("DiceEngine", () => {
  it("rolls every standard die in range using an injectable source", () => {
    for (const sides of [4, 6, 8, 10, 12, 20] as const) {
      const result = rollDiceExpression("1d" + sides, {
        randomSource: new SequenceRandomSource([1]),
      });
      expect(result.total).toBe(1);
      expect(result.terms[0]?.kind).toBe("dice");
    }
  });

  it("uses the standard d6 mapping when a rule calls for d3", () => {
    const low = rollDiceExpression("1d3", { randomSource: new SequenceRandomSource([1]) });
    const high = rollDiceExpression("1d3", { randomSource: new SequenceRandomSource([6]) });
    expect(low.total).toBe(1);
    expect(high.total).toBe(3);
    if (high.terms[0]?.kind === "dice") {
      expect(high.terms[0].dice[0]?.rawFaces).toEqual([6]);
      expect(high.terms[0].dice[0]?.face).toBe(3);
    }
  });

  it("rolls percentile d100 as two digits and maps 00 to 100", () => {
    const fortySeven = rollDiceExpression("1d100", {
      randomSource: new SequenceRandomSource([4, 7]),
    });
    const oneHundred = rollDiceExpression("1d100", {
      randomSource: new SequenceRandomSource([0, 0]),
    });
    expect(fortySeven.total).toBe(47);
    expect(oneHundred.total).toBe(100);
    if (oneHundred.terms[0]?.kind === "dice") {
      expect(oneHundred.terms[0].dice[0]?.rawFaces).toEqual([0, 0]);
    }
  });

  it("preserves signed dice terms and flat modifiers", () => {
    const result = rollDiceExpression("2d6+3-1d4", {
      randomSource: new SequenceRandomSource([2, 4, 3]),
    });
    expect(result.total).toBe(6);
    expect(result.terms).toHaveLength(3);
  });

  it("supports keep-high and keep-low while preserving dropped dice", () => {
    const highest = rollDiceExpression("4d6kh3", {
      randomSource: new SequenceRandomSource([1, 2, 4, 6]),
    });
    const lowest = rollDiceExpression("2d20kl1", {
      randomSource: new SequenceRandomSource([17, 4]),
    });
    expect(highest.total).toBe(12);
    expect(lowest.total).toBe(4);
    if (highest.terms[0]?.kind === "dice") {
      expect(highest.terms[0].dice.map((die) => die.kept)).toEqual([false, true, true, true]);
    }
  });

  it("uses two d20s for advantage and disadvantage", () => {
    const advantage = rollD20Check("advantage", {
      randomSource: new SequenceRandomSource([5, 16]),
    });
    const disadvantage = rollD20Check("disadvantage", {
      randomSource: new SequenceRandomSource([18, 3]),
    });
    expect(advantage.total).toBe(16);
    expect(advantage.checkMode).toBe("advantage");
    expect(disadvantage.total).toBe(3);
    expect(disadvantage.checkMode).toBe("disadvantage");
  });

  it("replays seeded random streams exactly across reconstructed instances", () => {
    const first = rollDiceExpression("12d20+3", {
      randomSource: new SeededRandomSource("kaifeng:world-tick:0042"),
    });
    const replay = rollDiceExpression("12d20+3", {
      randomSource: new SeededRandomSource("kaifeng:world-tick:0042"),
    });

    expect(replay.total).toBe(first.total);
    expect(replay.terms).toEqual(first.terms);
    const diceTerm = first.terms.find((term) => term.kind === "dice");
    if (!diceTerm || diceTerm.kind !== "dice") {
      throw new Error("Expected the seeded roll to contain a dice term.");
    }
    expect(diceTerm.dice).toHaveLength(12);
    expect(diceTerm.dice.every((die) => die.face >= 1 && die.face <= 20)).toBe(true);
  });

  it("rejects invalid seeded random stream inputs and ranges", () => {
    expect(() => new SeededRandomSource("")).toThrow(RangeError);
    expect(() => new SeededRandomSource("x".repeat(257))).toThrow(RangeError);
    expect(() => new SeededRandomSource("seed").nextInt(2, 2)).toThrow(RangeError);
    expect(() => new SeededRandomSource("seed").nextInt(0, 0x1_0000_0001)).toThrow(RangeError);
  });

  it("supports an ordinary d20 check", () => {
    const result = rollD20Check("normal", {
      randomSource: new SequenceRandomSource([20]),
    });
    expect(result.total).toBe(20);
    expect(result.terms[0]?.kind).toBe("dice");
  });

  it("rejects unsupported dice and executable or malformed expressions", () => {
    expect(() => parseDiceExpression("1d7")).toThrow(DiceExpressionError);
    expect(() => parseDiceExpression("process.exit()")).toThrow(DiceExpressionError);
    expect(() => parseDiceExpression("1d6 2d6")).toThrow(DiceExpressionError);
    expect(() => parseDiceExpression("101d6")).toThrow(DiceExpressionError);
    expect(() => parseDiceExpression("1d6+")).toThrow(DiceExpressionError);
    expect(() => parseDiceExpression("")).toThrow(DiceExpressionError);
  });

  it("rejects malformed token boundaries and invalid keep modifiers", () => {
    for (const expression of [
      "1d6++2",
      "1d6+-2",
      "1d6-+2",
      "1d6.5",
      "1d6e2",
      "1d6kh0",
      "1d6kl2",
      "0d6",
      "1d6+1000001",
    ]) {
      expect(() => parseDiceExpression(expression), expression).toThrow(DiceExpressionError);
    }
  });

  it("accepts normalized whitespace and case without changing the source expression", () => {
    const parsed = parseDiceExpression(" 2D6 + 3 ");
    expect(parsed.source).toBe(" 2D6 + 3 ");
    expect(parsed.terms).toHaveLength(2);
  });

  it("enforces expression, term and dice-count limits", () => {
    expect(() => parseDiceExpression("1d6+".repeat(12))).toThrow(DiceExpressionError);
    expect(() => parseDiceExpression("1d6+1+1+1+1+1+1+1+1+1+1+1+1+1+1+1+1+1+1+1+1")).toThrow(DiceExpressionError);
  });
});
