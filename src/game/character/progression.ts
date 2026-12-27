export const EXPERIENCE_THRESHOLDS = [
  0,
  300,
  900,
  2_700,
  6_500,
  14_000,
  23_000,
  34_000,
  48_000,
  64_000,
  85_000,
  100_000,
  120_000,
  140_000,
  165_000,
  195_000,
  225_000,
  265_000,
  305_000,
  355_000,
] as const;

export type ExperienceProgress = {
  level: number;
  experience: number;
  currentLevelThreshold: number;
  nextLevelThreshold: number | null;
  experienceIntoLevel: number;
  experienceToNextLevel: number;
  progressPercent: number;
  isMaxLevel: boolean;
};

export function getLevelForExperience(experience: number): number {
  if (!Number.isSafeInteger(experience) || experience < 0) {
    throw new RangeError("Experience must be a non-negative safe integer.");
  }
  let level = 1;
  for (let index = 1; index < EXPERIENCE_THRESHOLDS.length; index += 1) {
    const threshold = EXPERIENCE_THRESHOLDS[index];
    if (threshold !== undefined && experience >= threshold) {
      level = index + 1;
    } else {
      break;
    }
  }
  return level;
}

export function getExperienceProgress(experience: number): ExperienceProgress {
  const level = getLevelForExperience(experience);
  const currentLevelThreshold = EXPERIENCE_THRESHOLDS[level - 1];
  if (currentLevelThreshold === undefined) {
    throw new Error("Experience threshold table is incomplete.");
  }
  const nextLevelThreshold = EXPERIENCE_THRESHOLDS[level] ?? null;
  const isMaxLevel = nextLevelThreshold === null;
  const experienceIntoLevel = experience - currentLevelThreshold;
  const experienceToNextLevel = isMaxLevel ? 0 : nextLevelThreshold - experience;
  const progressPercent = isMaxLevel
    ? 100
    : Math.max(0, Math.min(100,
        (experienceIntoLevel / (nextLevelThreshold - currentLevelThreshold)) * 100,
      ));
  return {
    level,
    experience,
    currentLevelThreshold,
    nextLevelThreshold,
    experienceIntoLevel,
    experienceToNextLevel,
    progressPercent,
    isMaxLevel,
  };
}
