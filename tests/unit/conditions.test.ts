import { describe, expect, it } from "vitest";
import { getConditionEffects } from "@/game/rules/conditions";

describe("character condition rule effects", () => {
  it("combines condition disadvantage with requested advantage", () => {
    const effects = getConditionEffects(["poisoned"], "attack-roll", "physicalPower", "advantage");
    expect(effects.rollMode).toBe("normal");
  });

  it("grants attack advantage while invisible", () => {
    const effects = getConditionEffects(["invisible"], "attack-roll");
    expect(effects.rollMode).toBe("advantage");
  });

  it("prevents actions and movement while incapacitated", () => {
    const effects = getConditionEffects(["stunned"], "attack-roll");
    expect(effects.canAct).toBe(false);
    expect(effects.canMove).toBe(false);
    expect(effects.movementMode).toBe("none");
  });

  it("marks physical saves as automatic failures under paralysis", () => {
    const effects = getConditionEffects(["paralyzed"], "saving-throw", "agility");
    expect(effects.automaticFailure).toBe(true);
  });

  it("does not apply paralyzed auto-fail to comprehension saves", () => {
    const effects = getConditionEffects(["paralyzed"], "saving-throw", "comprehension");
    expect(effects.automaticFailure).toBe(false);
  });

  it("allows a prone character to crawl and imposes attack disadvantage", () => {
    const effects = getConditionEffects(["prone"], "attack-roll");
    expect(effects.movementMode).toBe("crawl");
    expect(effects.rollMode).toBe("disadvantage");
  });
});
