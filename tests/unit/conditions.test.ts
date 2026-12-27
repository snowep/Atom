import { describe, expect, it } from "vitest";
import {
  canUseHarmfulActionAgainstTarget,
  getConditionEffects,
  getTargetAttackEffects,
} from "@/game/rules/conditions";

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

describe("target-side condition rule effects", () => {
  it("grants advantage against a blinded target", () => {
    expect(getTargetAttackEffects({
      conditions: ["blinded"],
      attackRangeFeet: 10,
    }).rollMode).toBe("advantage");
  });

  it("imposes disadvantage against an invisible target", () => {
    expect(getTargetAttackEffects({
      conditions: ["invisible"],
      attackRangeFeet: 10,
    }).rollMode).toBe("disadvantage");
  });

  it("resolves Prone using attacker distance", () => {
    expect(getTargetAttackEffects({
      conditions: ["prone"],
      attackRangeFeet: 5,
    }).rollMode).toBe("advantage");
    expect(getTargetAttackEffects({
      conditions: ["prone"],
      attackRangeFeet: 10,
    }).rollMode).toBe("disadvantage");
  });

  it("cancels opposing target-condition advantage and disadvantage", () => {
    expect(getTargetAttackEffects({
      conditions: ["blinded", "invisible"],
      attackRangeFeet: 10,
    }).rollMode).toBe("normal");
  });

  it("makes a hit against a paralyzed or unconscious nearby target critical", () => {
    expect(getTargetAttackEffects({
      conditions: ["paralyzed"],
      attackRangeFeet: 5,
    }).criticalHitOnHit).toBe(true);
    expect(getTargetAttackEffects({
      conditions: ["unconscious"],
      attackRangeFeet: 5,
    }).criticalHitOnHit).toBe(true);
    expect(getTargetAttackEffects({
      conditions: ["paralyzed"],
      attackRangeFeet: 10,
    }).criticalHitOnHit).toBe(false);
  });

  it("combines target effects with an explicitly requested roll mode", () => {
    expect(getTargetAttackEffects({
      conditions: ["invisible"],
      attackRangeFeet: 10,
      requestedMode: "advantage",
    }).rollMode).toBe("normal");
  });

  it("rejects an impossible attack range", () => {
    expect(() => getTargetAttackEffects({
      conditions: ["prone"],
      attackRangeFeet: -1,
    })).toThrow(RangeError);
  });
});

describe("Charm target restrictions", () => {
  it("prevents harmful actions against the source of a charm", () => {
    expect(canUseHarmfulActionAgainstTarget([
      { condition: "charmed", sourceActorId: "charmer-id" },
    ], "charmer-id")).toBe(false);
  });

  it("allows harmful actions against other targets", () => {
    expect(canUseHarmfulActionAgainstTarget([
      { condition: "charmed", sourceActorId: "charmer-id" },
    ], "other-target-id")).toBe(true);
  });

  it("does not impose an unknown source restriction when no charmer is recorded", () => {
    expect(canUseHarmfulActionAgainstTarget([
      { condition: "charmed", sourceActorId: null },
    ], "target-id")).toBe(true);
  });
});
