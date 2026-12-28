import type { RandomSource } from "../../src/game/rules/dice/random";

export class SequenceRandomSource implements RandomSource {
  constructor(private readonly values: number[]) {}
  nextInt(minInclusive: number, maxExclusive: number): number {
    const value = this.values.shift();
    if (value === undefined) throw new Error("Test random sequence is exhausted.");
    if (value < minInclusive || value >= maxExclusive) {
      throw new Error("Test value is outside the requested range.");
    }
    return value;
  }
}
