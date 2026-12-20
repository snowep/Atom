export type MasteryProgress = {
  xp: number;
  rankIndex: number;
};

export type MasteryAdvanceResult = {
  progress: MasteryProgress;
  ranksGained: number;
  currentRank: string;
  nextRank: string | null;
  xpIntoRank: number;
  xpForNextRank: number | null;
};

function validateRanks(rankNames: readonly string[], thresholds: readonly number[]): void {
  if (rankNames.length === 0 || rankNames.length !== thresholds.length) {
    throw new Error("Mastery rank names and thresholds must have the same non-zero length.");
  }
  if (!rankNames.every((name) => name.trim())) throw new Error("Mastery rank names cannot be empty.");
  if (thresholds[0] !== 0) throw new Error("The first mastery threshold must be zero.");
  for (let index = 0; index < thresholds.length; index += 1) {
    if (!Number.isSafeInteger(thresholds[index]) || thresholds[index] < 0) {
      throw new Error("Mastery thresholds must be non-negative safe integers.");
    }
    if (index > 0 && thresholds[index] <= thresholds[index - 1]) {
      throw new Error("Mastery thresholds must increase strictly.");
    }
  }
}

export function createMasteryProgress(): MasteryProgress {
  return { xp: 0, rankIndex: 0 };
}

/**
 * Class mastery and profession mastery share the same deterministic engine,
 * but each path supplies its own authored rank names and XP thresholds.
 * Rarity is intentionally independent from mastery rank.
 */
export function advanceMastery(
  current: MasteryProgress,
  gainedXp: number,
  rankNames: readonly string[],
  thresholds: readonly number[],
): MasteryAdvanceResult {
  validateRanks(rankNames, thresholds);
  if (!Number.isSafeInteger(current.xp) || current.xp < 0) throw new Error("Current mastery XP must be a non-negative safe integer.");
  if (!Number.isSafeInteger(current.rankIndex) || current.rankIndex < 0 || current.rankIndex >= rankNames.length) {
    throw new Error("Current mastery rank index is invalid.");
  }
  if (!Number.isSafeInteger(gainedXp) || gainedXp < 0) throw new Error("Gained mastery XP must be a non-negative safe integer.");

  const totalXp = current.xp + gainedXp;
  if (!Number.isSafeInteger(totalXp)) throw new Error("Mastery XP exceeded its supported range.");
  let rankIndex = 0;
  for (let index = 0; index < thresholds.length; index += 1) {
    if (totalXp >= thresholds[index]) rankIndex = index;
    else break;
  }
  const nextThreshold = thresholds[rankIndex + 1] ?? null;
  const currentThreshold = thresholds[rankIndex];
  return {
    progress: { xp: totalXp, rankIndex },
    ranksGained: Math.max(0, rankIndex - current.rankIndex),
    currentRank: rankNames[rankIndex],
    nextRank: rankNames[rankIndex + 1] ?? null,
    xpIntoRank: totalXp - currentThreshold,
    xpForNextRank: nextThreshold === null ? null : nextThreshold - totalXp,
  };
}
