export type TurnResource = "action" | "bonus-action" | "reaction";

export type TurnBudget = {
  movementSpeed: number;
  movementRemaining: number;
  actionAvailable: boolean;
  bonusActionAvailable: boolean;
  reactionAvailable: boolean;
};

const MAX_MOVEMENT_SPEED = 120;

export function createTurnBudget(movementSpeed: number): TurnBudget {
  if (!Number.isSafeInteger(movementSpeed) || movementSpeed < 0 || movementSpeed > MAX_MOVEMENT_SPEED) {
    throw new RangeError("Movement speed must be an integer between 0 and 120.");
  }
  return {
    movementSpeed,
    movementRemaining: movementSpeed,
    actionAvailable: true,
    bonusActionAvailable: true,
    reactionAvailable: true,
  };
}

export function spendMovement(budget: TurnBudget, distance: number): TurnBudget {
  if (!Number.isSafeInteger(distance) || distance < 1) {
    throw new RangeError("Movement distance must be a positive integer.");
  }
  if (distance > budget.movementRemaining) {
    throw new RangeError("Movement distance exceeds the remaining movement budget.");
  }
  return { ...budget, movementRemaining: budget.movementRemaining - distance };
}

export function consumeTurnResource(budget: TurnBudget, resource: TurnResource): TurnBudget {
  if (resource === "action") {
    if (!budget.actionAvailable) throw new Error("The Action has already been used this turn.");
    return { ...budget, actionAvailable: false };
  }
  if (resource === "bonus-action") {
    if (!budget.bonusActionAvailable) throw new Error("The Bonus Action has already been used this turn.");
    return { ...budget, bonusActionAvailable: false };
  }
  if (!budget.reactionAvailable) throw new Error("The Reaction has already been used since the start of this turn.");
  return { ...budget, reactionAvailable: false };
}

/** Dash consumes an Action and grants movement equal to the creature's speed. */
export function dash(budget: TurnBudget): TurnBudget {
  const afterAction = consumeTurnResource(budget, "action");
  return {
    ...afterAction,
    movementRemaining: afterAction.movementRemaining + afterAction.movementSpeed,
  };
}

/** Start of a creature's next turn refreshes its turn resources, including Reaction. */
export function startTurn(budget: TurnBudget): TurnBudget {
  return {
    ...budget,
    movementRemaining: budget.movementSpeed,
    actionAvailable: true,
    bonusActionAvailable: true,
    reactionAvailable: true,
  };
}
