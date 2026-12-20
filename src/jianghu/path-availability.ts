export type PathRarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type PathKind = "class" | "profession";

export type PathHolder = {
  characterId: string;
  rarity: PathRarity;
  acquiredAtGameMinute: number;
};

export type PathAvailabilityRegistry = {
  holdersByPath: Record<string, PathHolder[]>;
};

export type PathClaimResult =
  | { ok: true; registry: PathAvailabilityRegistry }
  | { ok: false; registry: PathAvailabilityRegistry; reason: "already-held" | "capacity-reached" | "capacity-not-configured" };

export function createPathAvailabilityRegistry(): PathAvailabilityRegistry {
  return { holdersByPath: {} };
}

export function pathRegistryKey(kind: PathKind, pathId: string): string {
  if (!pathId.trim()) throw new Error("Path ID is required.");
  return `${kind}:${pathId}`;
}

/**
 * Common paths are open. Legendary paths are globally unique (one living holder).
 * Other limited rarities require an authored world capacity; no arbitrary player
 * counts are silently invented by the engine.
 */
export function getPathHolderLimit(rarity: PathRarity, authoredHolderLimit?: number): number | null {
  if (rarity === "common") return null;
  if (rarity === "legendary") return 1;
  if (authoredHolderLimit === undefined) return -1;
  if (!Number.isSafeInteger(authoredHolderLimit) || authoredHolderLimit < 1) {
    throw new Error("Authored holder limit must be a positive integer.");
  }
  return authoredHolderLimit;
}

export function claimClassOrProfession(
  registry: PathAvailabilityRegistry,
  kind: PathKind,
  pathId: string,
  characterId: string,
  rarity: PathRarity,
  acquiredAtGameMinute: number,
  authoredHolderLimit?: number,
): PathClaimResult {
  if (!characterId.trim()) throw new Error("Character ID is required.");
  if (!Number.isSafeInteger(acquiredAtGameMinute) || acquiredAtGameMinute < 0) {
    throw new Error("Acquisition game minute must be a non-negative safe integer.");
  }

  const key = pathRegistryKey(kind, pathId);
  const current = registry.holdersByPath[key] ?? [];
  if (current.some((holder) => holder.characterId === characterId)) {
    return { ok: false, registry, reason: "already-held" };
  }
  const limit = getPathHolderLimit(rarity, authoredHolderLimit);
  if (limit === -1) return { ok: false, registry, reason: "capacity-not-configured" };
  if (limit !== null && current.length >= limit) {
    return { ok: false, registry, reason: "capacity-reached" };
  }

  return {
    ok: true,
    registry: {
      holdersByPath: {
        ...registry.holdersByPath,
        [key]: [...current, { characterId, rarity, acquiredAtGameMinute }],
      },
    },
  };
}

/** Permanent death releases every class/profession capacity held by that character. */
export function releaseCharacterPaths(
  registry: PathAvailabilityRegistry,
  characterId: string,
): PathAvailabilityRegistry {
  if (!characterId.trim()) throw new Error("Character ID is required.");
  const holdersByPath: Record<string, PathHolder[]> = {};
  for (const [key, holders] of Object.entries(registry.holdersByPath)) {
    const remaining = holders.filter((holder) => holder.characterId !== characterId);
    if (remaining.length) holdersByPath[key] = remaining;
  }
  return { holdersByPath };
}

export function getPathHolders(registry: PathAvailabilityRegistry, kind: PathKind, pathId: string): readonly PathHolder[] {
  return registry.holdersByPath[pathRegistryKey(kind, pathId)] ?? [];
}
