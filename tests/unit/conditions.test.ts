import { describe, expect, it } from "vitest";
import {
  canMoveCloserToTarget,
  canUseHarmfulActionAgainstTarget,
  getConditionEffects,
  getSocialInteractionMode,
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

  it("applies frightened penalties only while its source is in line of sight", () => {
    const hiddenSource = getConditionEffects(["frightened"], "attack-roll", "physicalPower");
    const visibleSource = getConditionEffects(
      ["frightened"],
      "attack-roll",
      "physicalPower",
      "normal",
      { fearSourceInLineOfSight: true },
    );
    expect(hiddenSource.rollMode).toBe("normal");
    expect(visibleSource.rollMode).toBe("disadvantage");
  });

  it("applies grappled attack disadvantage only against a target other than the grappler", () => {
    const againstGrappler = getConditionEffects(
      ["grappled"], "attack-roll", "physicalPower", "normal",
      { targetActorId: "grappler", grapplerActorId: "grappler" },
    );
    const againstOther = getConditionEffects(
      ["grappled"], "attack-roll", "physicalPower", "normal",
      { targetActorId: "other", grapplerActorId: "grappler" },
    );
    expect(againstGrappler.rollMode).toBe("normal");
    expect(againstOther.rollMode).toBe("disadvantage");
  });

  it("automatically fails sight- and hearing-dependent checks when those senses are unavailable", () => {
    expect(getConditionEffects(
      ["blinded"], "ability-check", "perception", "normal", { checkRequiresSight: true },
    ).automaticFailure).toBe(true);
    expect(getConditionEffects(
      ["deafened"], "ability-check", "perception", "normal", { checkRequiresHearing: true },
    ).automaticFailure).toBe(true);
    expect(getConditionEffects(
      ["blinded"], "ability-check", "comprehension", "normal", { checkRequiresSight: false },
    ).automaticFailure).toBe(false);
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

describe("Charmed and Frightened source restrictions", () => {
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

  it("grants the charmer social-check advantage against the charmed actor", () => {
    expect(getSocialInteractionMode([
      { condition: "charmed", sourceActorId: "charmer-id" },
    ], "charmer-id")).toBe("advantage");
    expect(getSocialInteractionMode([
      { condition: "charmed", sourceActorId: "charmer-id" },
    ], "other-actor")).toBe("normal");
  });

  it("prevents voluntary movement closer to the source of fear", () => {
    expect(canMoveCloserToTarget([
      { condition: "frightened", sourceActorId: "fear-source" },
    ], "fear-source")).toBe(false);
    expect(canMoveCloserToTarget([
      { condition: "frightened", sourceActorId: "fear-source" },
    ], "other-target")).toBe(true);
  });
});
