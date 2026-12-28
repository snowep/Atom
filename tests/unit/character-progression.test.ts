import { describe, expect, it } from "vitest";
import { getExperienceProgress, getLevelForExperience } from "@/game/character/progression";

describe("character experience progression", () => {
  it("uses the level 1 through 20 XP threshold table", () => {
    expect(getLevelForExperience(0)).toBe(1);
    expect(getLevelForExperience(299)).toBe(1);
    expect(getLevelForExperience(300)).toBe(2);
    expect(getLevelForExperience(900)).toBe(3);
    expect(getLevelForExperience(355_000)).toBe(20);
    expect(getLevelForExperience(500_000)).toBe(20);
  });

  it("calculates progress to the next level", () => {
    expect(getExperienceProgress(450)).toMatchObject({
      level: 2,
      currentLevelThreshold: 300,
      nextLevelThreshold: 900,
      experienceIntoLevel: 150,
      experienceToNextLevel: 450,
      progressPercent: 25,
      isMaxLevel: false,
    });
  });

  it("marks level 20 as the cap", () => {
    expect(getExperienceProgress(355_000)).toMatchObject({
      level: 20,
      nextLevelThreshold: null,
      experienceToNextLevel: 0,
      progressPercent: 100,
      isMaxLevel: true,
    });
  });

  it("rejects negative and unsafe experience values", () => {
    expect(() => getLevelForExperience(-1)).toThrow(RangeError);
    expect(() => getLevelForExperience(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
  });
});
