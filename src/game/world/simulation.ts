import {
  MAX_OFFLINE_SIMULATION_HOURS,
  type WorldAction,
  type WorldNpcState,
} from "./types";

const HOUR_MS = 60 * 60 * 1000;

export function getOfflineAdvanceHours(lastSimulatedAt: Date, now: Date): {
  hours: number;
  skippedHours: number;
} {
  const elapsed = Math.max(0, now.getTime() - lastSimulatedAt.getTime());
  const elapsedHours = Math.floor(elapsed / HOUR_MS);
  return {
    hours: Math.min(elapsedHours, MAX_OFFLINE_SIMULATION_HOURS),
    skippedHours: Math.max(0, elapsedHours - MAX_OFFLINE_SIMULATION_HOURS),
  };
}

export function getWorldClockLabel(clockHour: number): string {
  if (!Number.isSafeInteger(clockHour) || clockHour < 0) {
    throw new RangeError("World clock hour must be a non-negative safe integer.");
  }
  const day = Math.floor(clockHour / 24) + 1;
  const hour = clockHour % 24;
  return "Day " + String(day) + " · " + String(hour).padStart(2, "0") + ":00";
}

export function selectScheduledAction(state: WorldNpcState, hour: number): WorldAction {
  const scheduled = state.schedule.find((entry) => entry.hour === hour % 24);
  if (scheduled) return scheduled.action;
  if (state.needs.fatigue >= 82) return "rest";
  if (state.needs.hunger >= 88) return "eat";
  return state.goal.kind;
}

export function deterministicInt(
  seed: string,
  scope: string,
  minInclusive: number,
  maxInclusive: number,
): number {
  if (
    !Number.isSafeInteger(minInclusive) ||
    !Number.isSafeInteger(maxInclusive) ||
    maxInclusive < minInclusive
  ) {
    throw new RangeError("Deterministic random bounds are invalid.");
  }
  let hash = 2166136261;
  const input = seed + "|" + scope;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const span = maxInclusive - minInclusive + 1;
  return minInclusive + ((hash >>> 0) % span);
}

export function calculateMarketPrice(basePrice: number, supply: number, demand: number): number {
  if (
    !Number.isSafeInteger(basePrice) || basePrice < 1 ||
    !Number.isSafeInteger(supply) || supply < 1 ||
    !Number.isSafeInteger(demand) || demand < 1
  ) {
    throw new RangeError("Market price inputs must be positive safe integers.");
  }
  const pressure = Math.max(0.5, Math.min(2.5, demand / supply));
  return Math.max(1, Math.min(100_000, Math.round(basePrice * pressure)));
}

export function moveMarketDemandTowardSupply(demand: number, supply: number): number {
  if (!Number.isSafeInteger(demand) || demand < 1 || !Number.isSafeInteger(supply) || supply < 1) {
    throw new RangeError("Market demand and supply must be positive safe integers.");
  }
  if (demand === supply) return demand;
  return demand > supply ? demand - 1 : demand + 1;
}

export function clampNeed(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}
