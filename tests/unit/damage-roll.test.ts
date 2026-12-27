import { describe, expect, it } from "vitest";
import { rollDamageExpression } from "@/game/rules/combat";
import { DiceExpressionError } from "@/game/rules/dice";
import type { RandomSource } from "@/game/rules/dice";

class SequenceRandomSource implements RandomSource {
  constructor(private readonly values: number[]) {}
  nextInt(minInclusive: number, maxExclusive: number): number {
    const value = this.values.shift();
    if (value === undefined) throw new Error("Test random sequence is exhausted.");
    if (value < minInclusive || value >= maxExclusive) throw new Error("Test value outside requested range.");
    return value;
  }
}

describe("damage rolls", () => {
  it("rolls normal damage dice and adds flat modifiers once", () => {
    const result = rollDamageExpression("1d8+4", {
      randomSource: new SequenceRandomSource([3]),
    });
    expect(result.critical).toBe(false);
    expect(result.rolledExpression).toBe("1d8+4");
    expect(result.roll.total).toBe(7);
  });

  it("doubles damage dice on critical hits but does not double flat modifiers", () => {
    const result = rollDamageExpression("1d8+4", {
      critical: true,
      randomSource: new SequenceRandomSource([3, 6]),
    });
    expect(result.critical).toBe(true);
    expect(result.rolledExpression).toBe("2d8+4");
    expect(result.roll.total).toBe(13);
    const diceTerm = result.roll.terms.find((term) => term.kind === "dice");
    if (!diceTerm || diceTerm.kind !== "dice") {
      throw new Error("Expected the critical damage roll to contain a dice term.");
    }
    expect(diceTerm.dice).toHaveLength(2);
  });

  it("doubles every dice term and preserves signed flat modifiers", () => {
    const result = rollDamageExpression("1d6+2d4-3", {
      critical: true,
      randomSource: new SequenceRandomSource([2, 4, 1, 3, 2, 4]),
    });
    expect(result.rolledExpression).toBe("2d6+4d4-3");
    expect(result.roll.total).toBe(2 + 4 + 1 + 3 + 2 + 4 - 3);
  });

  it("rejects critical expressions with keep-high or keep-low modifiers", () => {
    expect(() => rollDamageExpression("4d6kh3", {
      critical: true,
      randomSource: new SequenceRandomSource([1, 2, 3, 4]),
    })).toThrow(DiceExpressionError);
  });

  it("retains keep-high rules for ordinary non-critical rolls", () => {
    const result = rollDamageExpression("4d6kh3", {
      randomSource: new SequenceRandomSource([1, 2, 4, 6]),
    });
    expect(result.roll.total).toBe(12);
  });
});
