import { createHash, randomInt } from "node:crypto";

const UINT32_RANGE = 0x1_0000_0000;

export interface RandomSource {
  /** Return an unbiased integer in [minInclusive, maxExclusive). */
  nextInt(minInclusive: number, maxExclusive: number): number;
}

function validateRange(minInclusive: number, maxExclusive: number): number {
  if (
    !Number.isSafeInteger(minInclusive) ||
    !Number.isSafeInteger(maxExclusive) ||
    maxExclusive <= minInclusive
  ) {
    throw new RangeError("Random integer range is invalid.");
  }
  const range = maxExclusive - minInclusive;
  if (range > UINT32_RANGE) {
    throw new RangeError("Random integer range cannot exceed 2^32 values.");
  }
  return range;
}

/** Uses Node's unbiased cryptographic random integer generator for player-facing rolls. */
export class CryptoRandomSource implements RandomSource {
  nextInt(minInclusive: number, maxExclusive: number): number {
    validateRange(minInclusive, maxExclusive);
    return randomInt(minInclusive, maxExclusive);
  }
}

/**
 * A deterministic hash-counter stream for reproducible simulation and tests.
 * Reconstruct it with the same seed and call sequence to replay the same draws.
 * Modulo bias is avoided with rejection sampling over the full uint32 domain.
 */
export class SeededRandomSource implements RandomSource {
  private counter = 0;

  constructor(private readonly seed: string) {
    if (typeof seed !== "string" || seed.length < 1 || seed.length > 256) {
      throw new RangeError("Seed must contain 1 to 256 characters.");
    }
  }

  nextInt(minInclusive: number, maxExclusive: number): number {
    const range = validateRange(minInclusive, maxExclusive);
    const acceptedLimit = UINT32_RANGE - (UINT32_RANGE % range);

    while (true) {
      if (!Number.isSafeInteger(this.counter)) {
        throw new RangeError("Seeded random stream exhausted its counter.");
      }
      const digest = createHash("sha256")
        .update(this.seed)
        .update("\0")
        .update(String(this.counter))
        .digest();
      this.counter += 1;

      const sample = digest.readUInt32BE(0);
      if (sample < acceptedLimit) {
        return minInclusive + (sample % range);
      }
    }
  }
}

export function drawInt(source: RandomSource, minInclusive: number, maxExclusive: number): number {
  const value = source.nextInt(minInclusive, maxExclusive);
  if (!Number.isSafeInteger(value) || value < minInclusive || value >= maxExclusive) {
    throw new RangeError("Random source returned a value outside the requested range.");
  }
  return value;
}
