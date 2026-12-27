import { randomInt } from "node:crypto";

export interface RandomSource {
  /** Return an unbiased integer in [minInclusive, maxExclusive). */
  nextInt(minInclusive: number, maxExclusive: number): number;
}

export class CryptoRandomSource implements RandomSource {
  nextInt(minInclusive: number, maxExclusive: number): number {
    if (
      !Number.isSafeInteger(minInclusive) ||
      !Number.isSafeInteger(maxExclusive) ||
      maxExclusive <= minInclusive
    ) {
      throw new RangeError("Random integer range is invalid.");
    }
    return randomInt(minInclusive, maxExclusive);
  }
}

export function drawInt(source: RandomSource, minInclusive: number, maxExclusive: number): number {
  const value = source.nextInt(minInclusive, maxExclusive);
  if (!Number.isSafeInteger(value) || value < minInclusive || value >= maxExclusive) {
    throw new RangeError("Random source returned a value outside the requested range.");
  }
  return value;
}
