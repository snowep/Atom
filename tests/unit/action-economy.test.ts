import { describe, expect, it } from "vitest";
import {
  consumeTurnResource,
  createTurnBudget,
  dash,
  spendMovement,
  startTurn,
} from "@/game/rules/combat";

describe("combat turn economy", () => {
  it("allocates movement, an Action, a Bonus Action and a Reaction", () => {
    expect(createTurnBudget(30)).toEqual({
      movementSpeed: 30,
      movementRemaining: 30,
      actionAvailable: true,
      bonusActionAvailable: true,
      reactionAvailable: true,
    });
  });

  it("allows movement to be split across a turn", () => {
    const firstMove = spendMovement(createTurnBudget(30), 10);
    const secondMove = spendMovement(firstMove, 15);
    expect(secondMove.movementRemaining).toBe(5);
    expect(() => spendMovement(secondMove, 6)).toThrow(RangeError);
  });

  it("allows each action resource once per turn", () => {
    let budget = createTurnBudget(30);
    budget = consumeTurnResource(budget, "action");
    budget = consumeTurnResource(budget, "bonus-action");
    budget = consumeTurnResource(budget, "reaction");
    expect(budget.actionAvailable).toBe(false);
    expect(budget.bonusActionAvailable).toBe(false);
    expect(budget.reactionAvailable).toBe(false);
    expect(() => consumeTurnResource(budget, "action")).toThrow();
    expect(() => consumeTurnResource(budget, "bonus-action")).toThrow();
    expect(() => consumeTurnResource(budget, "reaction")).toThrow();
  });

  it("Dash consumes an Action and adds movement equal to speed", () => {
    const afterMoving = spendMovement(createTurnBudget(30), 10);
    const afterDash = dash(afterMoving);
    expect(afterDash.actionAvailable).toBe(false);
    expect(afterDash.movementRemaining).toBe(50);
    expect(() => dash(afterDash)).toThrow();
  });

  it("refreshes all turn resources at the start of the next turn", () => {
    let budget = createTurnBudget(30);
    budget = spendMovement(budget, 20);
    budget = consumeTurnResource(budget, "action");
    budget = consumeTurnResource(budget, "reaction");
    expect(startTurn(budget)).toEqual(createTurnBudget(30));
  });

  it("rejects invalid movement speeds and distances", () => {
    expect(() => createTurnBudget(-1)).toThrow(RangeError);
    expect(() => createTurnBudget(121)).toThrow(RangeError);
    expect(() => spendMovement(createTurnBudget(30), 0)).toThrow(RangeError);
  });
});
