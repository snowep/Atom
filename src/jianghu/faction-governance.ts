import { advanceWorldTime, attemptSkillCheck, type FactionId, type Place, type Save } from "./engine";

export type FactionActionId = "relief" | "patrol" | "mediate" | "petition";

export type FactionActionOption = {
  id: FactionActionId;
  label: string;
  description: string;
};

const OPTIONS: Partial<Record<Place, readonly FactionActionOption[]>> = {
  village: [
    { id: "relief", label: "Organize community relief", description: "Contribute 12 coins to ease local pressure and earn the village's confidence." },
    { id: "mediate", label: "Mediate a local dispute", description: "Spend 8 stamina and make a Persuasion check to reduce tension." },
  ],
  forest: [
    { id: "patrol", label: "Patrol the forest road", description: "Spend 12 stamina and make a Survival check to reduce bandit pressure." },
  ],
  market: [
    { id: "mediate", label: "Settle a market dispute", description: "Spend 8 stamina and make a Persuasion check to improve local relations." },
  ],
  "river-town": [
    { id: "relief", label: "Support river-town relief", description: "Contribute 12 coins to support the crossing community." },
    { id: "patrol", label: "Patrol the river road", description: "Spend 12 stamina and make a Survival check to protect the route." },
    { id: "mediate", label: "Mediate a trade dispute", description: "Spend 8 stamina and make a Persuasion check to reduce local tension." },
  ],
  sect: [
    { id: "petition", label: "Submit a sect petition", description: "Spend 8 stamina and make a Persuasion check before the outer court." },
  ],
  "mountain-pass": [
    { id: "patrol", label: "Patrol the mountain pass", description: "Spend 12 stamina and make a Survival check to protect the route." },
  ],
};

type FactionCheck = {
  roll: number;
  dice: number[];
  mode: "normal" | "advantage" | "disadvantage";
  modifier: number;
  total: number;
  difficulty: number;
  success: boolean;
};

export type FactionActionResult = {
  save: Save;
  message: string;
  ok: boolean;
  success?: boolean;
  roll?: FactionCheck;
};

const clamp = (value: number): number => Math.max(-100, Math.min(100, value));

export function getFactionActionsForPlace(place: Place): readonly FactionActionOption[] {
  return OPTIONS[place] ?? [];
}

function adjustStanding(save: Save, faction: FactionId, amount: number): void {
  save.factionStanding[faction] = clamp((save.factionStanding[faction] ?? 0) + amount);
  save.factionReputation[faction] = clamp((save.factionReputation[faction] ?? 0) + amount);
}

export function resolveFactionAction(save: Save, action: FactionActionId): FactionActionResult {
  const option = getFactionActionsForPlace(save.place).find((entry) => entry.id === action);
  if (!option) return { save, message: "This local action is not available here.", ok: false };

  const flag = `faction-action:${save.day}:${save.place}:${action}`;
  if (save.flags.includes(flag)) {
    return { save, message: "You have already taken this local action here today.", ok: false };
  }

  const coinCost = action === "relief" ? 12 : 0;
  const staminaCost = action === "relief" ? 0 : action === "patrol" ? 12 : 8;
  if (save.coins < coinCost) return { save, message: "You need 12 coins to organize relief.", ok: false };
  if (save.stamina < staminaCost) return { save, message: `You need ${staminaCost} stamina for this local action.`, ok: false };

  let next = structuredClone(save);
  let check: FactionCheck | undefined;
  if (action === "patrol" || action === "mediate" || action === "petition") {
    const result = attemptSkillCheck(
      save,
      action === "patrol" ? "survival" : "persuasion",
      action === "petition" ? 15 : 13,
    );
    next = result.save;
    check = {
      roll: result.roll,
      dice: result.dice.map((die) => die.value),
      mode: result.mode,
      modifier: result.modifier,
      total: result.total,
      difficulty: result.difficulty,
      success: result.success,
    };
  }

  next.coins -= coinCost;
  next.stamina -= staminaCost;
  const territory = next.territories[next.place];
  const controller = territory.controller;
  const success = check?.success ?? true;
  let effect = "";

  if (action === "relief") {
    territory.pressure = Math.max(0, territory.pressure - 8);
    adjustStanding(next, controller, 3);
    if (controller === "willowbank") adjustStanding(next, "merchant-guild", 1);
    effect = "Local pressure fell by 8; the community's confidence improved.";
  } else if (action === "patrol") {
    if (success) {
      territory.pressure = Math.max(0, territory.pressure - 10);
      adjustStanding(next, controller, 3);
      if (controller !== "bamboo-bandits") adjustStanding(next, "bamboo-bandits", -2);
      effect = "The route is safer. Local pressure fell by 10.";
    } else {
      effect = "The patrol found no safe opportunity to push the threat back.";
    }
  } else if (action === "mediate") {
    if (success) {
      territory.pressure = Math.max(0, territory.pressure - 5);
      adjustStanding(next, controller, 2);
      if (controller === "willowbank" || controller === "merchant-guild") {
        adjustStanding(next, controller === "willowbank" ? "merchant-guild" : "willowbank", 1);
      }
      effect = "The dispute was settled. Local pressure fell by 5.";
    } else {
      adjustStanding(next, controller, -1);
      effect = "The parties remain divided; local confidence in your judgment slipped.";
    }
  } else {
    if (success) {
      territory.pressure = Math.max(0, territory.pressure - 3);
      adjustStanding(next, "azure-sect", 4);
      effect = "The petition was heard. Your standing with Azure Mountain Sect improved.";
    } else {
      adjustStanding(next, "azure-sect", -1);
      effect = "The petition was declined. The outer court expects stronger grounds.";
    }
  }

  territory.stability = 100 - territory.pressure;
  territory.contested = territory.pressure >= 60;
  territory.lastShiftDay = next.day;
  next.flags.push(flag);
  const timeEvent = advanceWorldTime(next, 60);
  const checkText = check
    ? ` D20: ${check.roll} ${check.modifier >= 0 ? "+" : ""}${check.modifier} = ${check.total} vs DC ${check.difficulty} (${success ? "success" : "failure"}).`
    : "";
  const title = action === "relief" ? "Community relief organized"
    : action === "patrol" ? "Local road patrol"
      : action === "mediate" ? "Local dispute mediation" : "Sect petition";
  const text = `${option.label}. ${effect}${checkText}`;
  const eventId = `local-affairs-${save.day}-${save.place}-${action}`;
  const entry = { id: eventId, day: next.day, title, text };
  next.journal = [...next.journal, entry].slice(-200);
  next.worldEvents = [...next.worldEvents, {
    id: eventId,
    day: next.day,
    hour: next.hour,
    minute: next.minute,
    place: next.place,
    title,
    text,
  }].slice(-200);
  const message = `${effect}${checkText}${timeEvent ? ` ${timeEvent.text}` : ""}`;
  return { save: next, message, ok: true, success, ...(check ? { roll: check } : {}) };
}
