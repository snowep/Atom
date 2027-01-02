import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { clampNeed, deterministicInt } from "@/game/world/simulation";
import { findBoundedGoalRoute, MAX_NPC_GOAL_ACTION_PROGRESS, planNpcAction, type NpcPlanningContext } from "@/game/world/planner";
import { WorldFactionStateSchema, WorldLocationStateSchema, WorldNpcStateSchema, type WorldNpcState } from "@/game/world/types";
import { getDatabase } from "@/server/db";
import { worldFactions, worldLocations, worldMemories, worldNpcs, worldRelationships, worldResources } from "@/server/db/schema";
import { recordWorldEventIfAbsentTx, recordWorldEventTx } from "./events";
import { consumeNpcFood, getNpcFoodAvailability, updateMarketAfterWork } from "./markets";

type GameDatabase = ReturnType<typeof getDatabase>;
type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];
type NpcRow = typeof worldNpcs.$inferSelect;

function parseJson<T>(value: string, parser: { parse: (input: unknown) => T }): T {
  let parsed: unknown;
  try { parsed = JSON.parse(value) as unknown; }
  catch { throw new Error("Stored world data is not valid JSON."); }
  return parser.parse(parsed);
}

type FactionContribution = {
  factionName: string;
  description: string;
};

function contributeToFaction(
  tx: GameTransaction,
  worldId: string,
  factionId: string | null,
  contribution: "work" | "training",
  now: Date,
): FactionContribution | null {
  if (!factionId) return null;
  const faction = tx.select().from(worldFactions).where(and(
    eq(worldFactions.id, factionId),
    eq(worldFactions.worldId, worldId),
  )).get();
  if (!faction) return null;
  const state = parseJson(faction.payload, WorldFactionStateSchema);
  if (contribution === "work") {
    state.treasury = Math.min(1_000_000, state.treasury + 1);
  } else {
    state.influence = Math.min(1000, state.influence + 1);
  }
  tx.update(worldFactions).set({
    payload: JSON.stringify(state),
    updatedAt: now,
  }).where(eq(worldFactions.id, faction.id)).run();
  return {
    factionName: faction.name,
    description: contribution === "work"
      ? "received one treasury contribution from active member work"
      : "gained influence from an active member's martial training",
  };
}

function advanceGoalProgress(state: WorldNpcState, action: Exclude<WorldNpcState["goal"]["kind"], "travel">, locationId: string): void {
  if (state.goal.kind !== action) return;
  if (state.goal.targetLocationId && state.goal.targetLocationId !== locationId) return;
  if (state.goal.progress < MAX_NPC_GOAL_ACTION_PROGRESS) state.goal.progress += 1;
  if (state.goal.progress >= MAX_NPC_GOAL_ACTION_PROGRESS) state.goal.targetLocationId = null;
}

function rotateCompletedNpcGoal(
  state: WorldNpcState,
  npcRow: NpcRow,
  clockHour: number,
  seed: string,
): void {
  const complete = state.goal.kind === "travel"
    ? state.goal.progress >= 1
    : state.goal.progress >= MAX_NPC_GOAL_ACTION_PROGRESS;
  if (!complete) return;

  const profile = npcRow.profession.trim().toLowerCase();
  const assign = (kind: WorldNpcState["goal"]["kind"], description: string, targetLocationId: string | null): void => {
    state.goal = { kind, description, targetLocationId, progress: 0 };
  };

  if (profile.includes("herbalist")) {
    if (state.goal.kind === "gather") {
      assign("work", "Prepare and sell gathered medicinal stock", "loc-kaifeng");
    } else {
      assign("gather", "Restock medicinal herbs from the bamboo grove", "loc-bamboo-grove");
    }
    return;
  }
  if (profile.includes("blacksmith")) {
    if (state.goal.kind === "gather") {
      assign("work", "Refine gathered iron sand into market ingots", "loc-kaifeng");
    } else {
      assign("gather", "Collect iron sand for the forge", "loc-jade-river");
    }
    return;
  }
  if (profile.includes("fisher")) {
    if (state.goal.kind === "gather") {
      assign("work", "Supply the river market with the day's catch", "loc-jade-river");
    } else {
      assign("gather", "Bring in a fresh catch from the Jade River", "loc-jade-river");
    }
    return;
  }
  if (profile.includes("innkeeper")) {
    if (state.goal.kind === "socialize") {
      assign("work", "Keep the riverside inn supplied", "loc-kaifeng");
    } else {
      assign("socialize", "Maintain the inn's ties with local travelers", "loc-kaifeng");
    }
    return;
  }
  if (profile.includes("city guard")) {
    assign(
      "work",
      "Patrol and maintain order at the current post",
      npcRow.locationId === "loc-jade-river" ? "loc-jade-river" : "loc-kaifeng",
    );
    return;
  }
  if (profile.includes("iron crane")) {
    if (state.goal.kind === "train") {
      assign("gather", "Collect materials along the lower mountain path", "loc-bamboo-grove");
    } else {
      assign("train", "Return to Azure Peak for martial practice", "loc-azure-peak");
    }
    return;
  }

  const availableActions: WorldNpcState["goal"]["kind"][] = ["work", "gather", "train", "socialize", "rest"];
  const alternatives = availableActions.filter((kind) => kind !== state.goal.kind);
  const selected = alternatives[deterministicInt(seed, "npc-goal-cycle:" + npcRow.id + ":" + clockHour, 0, alternatives.length - 1)];
  if (selected) {
    assign(selected, "Pursue a new daily priority", npcRow.locationId);
  } else {
    state.goal.progress = 0;
    state.goal.targetLocationId = npcRow.locationId;
  }
}

function updateRelationship(
  tx: GameTransaction,
  worldId: string,
  fromNpcId: string,
  toNpcId: string,
  clockHour: number,
  seed: string,
): void {
  if (fromNpcId === toNpcId) return;
  const existing = tx.select().from(worldRelationships).where(and(
    eq(worldRelationships.fromNpcId, fromNpcId),
    eq(worldRelationships.toNpcId, toNpcId),
  )).get();
  const affinityDelta = deterministicInt(seed, clockHour + ":" + fromNpcId + ":" + toNpcId, 1, 2);
  const trustDelta = deterministicInt(seed, clockHour + ":trust:" + fromNpcId + ":" + toNpcId, 0, 1);
  const now = new Date();
  if (existing) {
    tx.update(worldRelationships).set({
      affinity: Math.max(-100, Math.min(100, existing.affinity + affinityDelta)),
      trust: Math.max(-100, Math.min(100, existing.trust + trustDelta)),
      updatedAt: now,
    }).where(eq(worldRelationships.id, existing.id)).run();
    return;
  }
  tx.insert(worldRelationships).values({
    id: randomUUID(),
    worldId,
    fromNpcId,
    toNpcId,
    affinity: affinityDelta,
    trust: trustDelta,
    payload: JSON.stringify({ basis: "shared-social-activity", createdAtClockHour: clockHour }),
    updatedAt: now,
  }).run();
}

function addResourceToNpc(
  tx: GameTransaction,
  npcRow: NpcRow,
  state: WorldNpcState,
  clockHour: number,
  seed: string,
  now: Date,
): { state: WorldNpcState; description: string } {
  if (state.goal.kind === "gather" && state.goal.progress >= MAX_NPC_GOAL_ACTION_PROGRESS) {
    return { state, description: "completed the planned collection and preserved the remaining local resources" };
  }

  const available = tx.select().from(worldResources).where(and(
    eq(worldResources.worldId, npcRow.worldId),
    eq(worldResources.locationId, npcRow.locationId),
  )).all().filter((resource) => resource.quantity > 0)
    .sort((left, right) => left.resourceId.localeCompare(right.resourceId));
  const profile = npcRow.profession.trim().toLowerCase();
  const preferredResourceId = profile.includes("herbalist")
    ? "wild-herb"
    : profile.includes("blacksmith")
      ? "iron-sand"
      : profile.includes("fisher")
        ? "river-fish"
        : null;
  const preferred = preferredResourceId
    ? available.find((resource) => resource.resourceId === preferredResourceId)
    : undefined;
  const selected = preferred ?? (available.length > 0
    ? available[deterministicInt(seed, clockHour + ":" + npcRow.id + ":resource", 0, available.length - 1)]
    : null);

  if (!selected) {
    state.needs.fatigue = clampNeed(state.needs.fatigue + 3);
    return { state, description: "searched the area, but no usable resource was available" };
  }

  const remaining = Math.max(0, selected.quantity - 1);
  tx.update(worldResources).set({
    quantity: remaining,
    updatedAt: now,
  }).where(eq(worldResources.id, selected.id)).run();
  if (remaining <= Math.max(1, Math.floor(selected.capacity * 0.2))) {
    recordWorldEventIfAbsentTx(tx, {
      worldId: npcRow.worldId,
      locationId: npcRow.locationId,
      eventType: "resource-shortage",
      title: selected.resourceId.replace(/-/g, " ") + " running low",
      description: selected.resourceId.replace(/-/g, " ") + " is becoming scarce after recent gathering.",
      clockHour,
      actorNpcIds: [npcRow.id],
      now,
    }, 12);
  }
  state.inventory[selected.resourceId] = (state.inventory[selected.resourceId] ?? 0) + 1;
  advanceGoalProgress(state, "gather", npcRow.locationId);
  state.needs.fatigue = clampNeed(state.needs.fatigue + 9);
  state.needs.hunger = clampNeed(state.needs.hunger + 4);
  return { state, description: "gathered one " + selected.resourceId.replace(/-/g, " ") };
}

export function spreadLocalRumors(
  tx: GameTransaction,
  worldId: string,
  clockHour: number,
  now: Date,
): void {
  const recentWitnessed = tx.select().from(worldMemories).where(and(
    eq(worldMemories.worldId, worldId),
    eq(worldMemories.knowledgeKind, "witnessed"),
  )).orderBy(desc(worldMemories.clockHour)).limit(60).all();
  const npcs = tx.select().from(worldNpcs).where(eq(worldNpcs.worldId, worldId)).all();
  const npcById = new Map(npcs.map((npc) => [npc.id, npc]));

  const rumorCountByEvent = new Map<string, number>();
  for (const memory of recentWitnessed) {
    if (clockHour - memory.clockHour > 12) continue;
    if ((rumorCountByEvent.get(memory.eventId) ?? 0) >= 2) continue;
    const source = npcById.get(memory.npcId);
    if (!source) continue;
    for (const listener of npcs) {
      if ((rumorCountByEvent.get(memory.eventId) ?? 0) >= 2) break;
      if (listener.id === source.id || listener.locationId !== source.locationId) continue;
      const listenerState = parseJson(listener.payload, WorldNpcStateSchema);
      if (listenerState.personality.sociability < 45) continue;
      const alreadyKnows = tx.select().from(worldMemories).where(and(
        eq(worldMemories.npcId, listener.id),
        eq(worldMemories.eventId, memory.eventId),
      )).get();
      if (alreadyKnows) continue;
      tx.insert(worldMemories).values({
        id: randomUUID(),
        worldId,
        npcId: listener.id,
        eventId: memory.eventId,
        knowledgeKind: "rumor",
        sourceNpcId: source.id,
        clockHour,
        payload: JSON.stringify({
          summary: "Heard from " + source.name + ": " + (JSON.parse(memory.payload) as { summary?: string }).summary,
          source: "local-conversation",
          originalClockHour: memory.clockHour,
        }),
        createdAt: now,
      }).run();
      rumorCountByEvent.set(memory.eventId, (rumorCountByEvent.get(memory.eventId) ?? 0) + 1);
    }
  }
}

export function runNpcAction(
  tx: GameTransaction,
  worldId: string,
  seed: string,
  clockHour: number,
  npcRow: NpcRow,
  now: Date,
): void {
  const state = parseJson(npcRow.payload, WorldNpcStateSchema);
  rotateCompletedNpcGoal(state, npcRow, clockHour, seed);
  state.needs.hunger = clampNeed(state.needs.hunger + 1);
  state.needs.fatigue = clampNeed(state.needs.fatigue + 1);
  state.needs.qi = clampNeed(state.needs.qi + 1);

  // Record shortages against the NPC's location at the start of this decision.
  // This preserves the signal even if the chosen action moves the NPC elsewhere.
  if (state.needs.hunger >= 85
    && getNpcFoodAvailability(tx, npcRow.locationId, state.inventory, state.needs.wealth) === 0) {
    recordWorldEventIfAbsentTx(tx, {
      worldId,
      locationId: npcRow.locationId,
      eventType: "food-shortage",
      title: "Food shortage",
      description: npcRow.name + " and other locals are struggling to find affordable food.",
      clockHour,
      actorNpcIds: [npcRow.id],
      now,
    }, 12);
  }

  const scheduleEntry = state.schedule.find((entry) => entry.hour === clockHour % 24);
  if (scheduleEntry?.action === "travel" && scheduleEntry.locationId) {
    state.scheduledDestinationId = scheduleEntry.locationId === npcRow.locationId
      ? null
      : scheduleEntry.locationId;
  }
  if (state.scheduledDestinationId === npcRow.locationId) {
    state.scheduledDestinationId = null;
  }

  let planningContext: NpcPlanningContext = {
    availableResourceCount: 0,
    nearbyNpcCount: 0,
    connectedLocationCount: 0,
    goalTargetConnected: false,
    goalLocationReached: false,
    availableFoodCount: getNpcFoodAvailability(tx, npcRow.locationId, state.inventory, state.needs.wealth),
    currentLocationId: npcRow.locationId,
    goalRoute: null,
  };

  // Authored schedule entries remain commitments. Scheduled travel creates a
  // persisted destination order; unscheduled hours continue it unless recovery
  // is needed. Other unscheduled hours use the utility planner as before.
  if (!scheduleEntry) {
    const locationRows = tx.select().from(worldLocations)
      .where(eq(worldLocations.worldId, worldId)).all();
    const locationStates = new Map(locationRows.map((location) => [
      location.id,
      parseJson(location.payload, WorldLocationStateSchema),
    ]));
    const connectionsByLocation = Object.fromEntries(
      [...locationStates.entries()].map(([locationId, locationState]) => [
        locationId,
        locationState.connections,
      ]),
    );
    const currentLocationState = locationStates.get(npcRow.locationId);
    const localResources = tx.select().from(worldResources).where(and(
      eq(worldResources.worldId, worldId),
      eq(worldResources.locationId, npcRow.locationId),
    )).all();
    const nearbyNpcCount = tx.select().from(worldNpcs).where(and(
      eq(worldNpcs.worldId, worldId),
      eq(worldNpcs.locationId, npcRow.locationId),
    )).all().filter((other) => other.id !== npcRow.id).length;
    const connections = currentLocationState?.connections ?? [];
    const goalRoute = state.goal.targetLocationId
      ? findBoundedGoalRoute(
        npcRow.locationId,
        state.goal.targetLocationId,
        connectionsByLocation,
      )
      : null;
    planningContext = {
      availableResourceCount: localResources.filter((resource) => resource.quantity > 0).length,
      nearbyNpcCount,
      connectedLocationCount: connections.length,
      goalTargetConnected: Boolean(state.goal.targetLocationId && connections.includes(state.goal.targetLocationId)),
      availableFoodCount: getNpcFoodAvailability(tx, npcRow.locationId, state.inventory, state.needs.wealth),
      goalLocationReached: Boolean(state.goal.targetLocationId && state.goal.targetLocationId === npcRow.locationId),
      currentLocationId: npcRow.locationId,
      goalRoute,
    };
  }

  const urgentMeal = state.needs.hunger >= 78
    && (planningContext.availableFoodCount ?? 0) > 0
    && scheduleEntry?.action !== "rest";
  const actionPlan = urgentMeal
    ? { action: "eat" as const, source: "utility" as const, candidates: [] }
    : planNpcAction(state, clockHour, planningContext, seed, npcRow.id);
  const continueScheduledJourney = !scheduleEntry
    && state.scheduledDestinationId !== null
    && actionPlan.action !== "rest"
    && actionPlan.action !== "eat";
  const action = continueScheduledJourney ? "travel" : actionPlan.action;
  let locationId = npcRow.locationId;
  let activity = "Moving through daily life";
  let eventType = "npc-activity";
  let title = npcRow.name + " acts";
  let description = "";

  switch (action) {
    case "eat": {
      const meal = consumeNpcFood(tx, locationId, state.inventory, state.needs.wealth, now);
      if (meal) {
        state.inventory = meal.inventory;
        state.needs.wealth = meal.wealth;
        state.needs.hunger = clampNeed(state.needs.hunger - 42);
        state.needs.fatigue = clampNeed(state.needs.fatigue + 1);
        activity = "Eating and replenishing supplies";
        title = npcRow.name + " eats";
        description = meal.source === "market"
          ? "bought and ate " + meal.itemId.replace(/-/g, " ") + " from the local market"
          : "ate carried " + meal.itemId.replace(/-/g, " ") + " and relieved hunger";
        eventType = meal.source === "market" ? "npc-market-purchase" : "npc-meal";
      } else {
        state.needs.fatigue = clampNeed(state.needs.fatigue + 3);
        activity = "Searching for food";
        title = npcRow.name + " searches for food";
        description = "could not find affordable food nearby and remained hungry";
        eventType = "food-shortage";
      }
      break;
    }
    case "rest":
      state.needs.fatigue = clampNeed(state.needs.fatigue - 28);
      state.needs.qi = clampNeed(state.needs.qi + 12);
      advanceGoalProgress(state, "rest", locationId);
      activity = "Resting and recovering";
      title = npcRow.name + " rests";
      description = "recovered from fatigue and replenished internal energy";
      break;
    case "work": {
      state.needs.fatigue = clampNeed(state.needs.fatigue + 5);
      state.needs.hunger = clampNeed(state.needs.hunger + 4);
      state.needs.wealth = clampNeed(state.needs.wealth + 1);
      state.skills.profession = Math.min(100, state.skills.profession + 1);
      const production = updateMarketAfterWork(tx, locationId, npcRow.profession, state.inventory, now);
      state.inventory = production.inventory;
      if (!production.blockedReason) advanceGoalProgress(state, "work", locationId);
      const factionContribution = contributeToFaction(tx, worldId, state.factionId, "work", now);
      activity = "Working as " + npcRow.profession.toLowerCase();
      title = npcRow.name + " works";
      description = production.produced.length > 0
        ? "completed a shift, consumed required inputs and supplied " + production.produced.join(", ") + " to the local market"
        : production.blockedReason
          ? "completed a shift but " + production.blockedReason
          : "completed a shift and provided " + npcRow.profession.toLowerCase() + " services";
      if (factionContribution) description += "; " + factionContribution.description + " to " + factionContribution.factionName;
      break;
    }
    case "gather": {
      const gathered = addResourceToNpc(tx, npcRow, state, clockHour, seed, now);
      activity = "Gathering resources";
      title = npcRow.name + " gathers";
      description = gathered.description;
      eventType = "resource-gathered";
      break;
    }
    case "train": {
      state.needs.fatigue = clampNeed(state.needs.fatigue + 11);
      state.needs.qi = clampNeed(state.needs.qi - 8);
      state.skills.martial = Math.min(100, state.skills.martial + 1);
      advanceGoalProgress(state, "train", locationId);
      const factionContribution = contributeToFaction(tx, worldId, state.factionId, "training", now);
      activity = "Practising martial fundamentals";
      title = npcRow.name + " trains";
      description = "completed a focused training session and improved martial discipline";
      if (factionContribution) description += "; " + factionContribution.description + " for " + factionContribution.factionName;
      eventType = "npc-training";
      break;
    }
    case "travel": {
      const location = tx.select().from(worldLocations)
        .where(eq(worldLocations.id, locationId)).get();
      if (location) {
        const locationState = parseJson(location.payload, WorldLocationStateSchema);
        const requested = state.scheduledDestinationId
          ?? scheduleEntry?.locationId
          ?? actionPlan.destinationId
          ?? state.goal.targetLocationId;
        let destination: string | null = null;
        if (requested === locationId) {
          state.scheduledDestinationId = null;
        } else if (requested) {
          const routeLocations = tx.select().from(worldLocations)
            .where(eq(worldLocations.worldId, worldId)).all();
          const connectionsByLocation = Object.fromEntries(routeLocations.map((entry) => [
            entry.id,
            parseJson(entry.payload, WorldLocationStateSchema).connections,
          ]));
          const route = findBoundedGoalRoute(locationId, requested, connectionsByLocation);
          destination = route?.[1] ?? null;
        } else {
          destination = locationState.connections.length > 0
            ? locationState.connections[deterministicInt(seed, clockHour + ":" + npcRow.id + ":route", 0, locationState.connections.length - 1)]
            : null;
        }
        if (destination) {
          locationId = destination;
          if (state.scheduledDestinationId === destination) state.scheduledDestinationId = null;
          state.needs.fatigue = clampNeed(state.needs.fatigue + 7);
          if (state.goal.kind === "travel" && state.goal.targetLocationId === destination) {
            state.goal.progress += 1;
            state.goal.targetLocationId = null;
          }
          activity = "Travelling between locations";
          title = npcRow.name + " travels";
          const destinationName = tx.select().from(worldLocations)
            .where(eq(worldLocations.id, destination)).get()?.name ?? "another location";
          description = "travelled from " + location.name + " to " + destinationName;
          eventType = "npc-travel";
        } else {
          activity = requested === locationId ? "At the scheduled destination" : "Waiting for a safe route";
          title = npcRow.name + (requested === locationId ? " arrives" : " waits");
          description = requested === locationId
            ? "was already at the scheduled destination"
            : "could not find a connected route to the requested destination and stayed in place";
        }
      }
      break;
    }
    case "socialize": {
      const nearby = tx.select().from(worldNpcs).where(and(
        eq(worldNpcs.worldId, worldId),
        eq(worldNpcs.locationId, locationId),
      )).all().filter((other) => other.id !== npcRow.id);
      for (const other of nearby) {
        updateRelationship(tx, worldId, npcRow.id, other.id, clockHour, seed);
      }
      state.needs.fatigue = clampNeed(state.needs.fatigue + 2);
      advanceGoalProgress(state, "socialize", locationId);
      activity = nearby.length > 0 ? "Talking with other locals" : "Taking a quiet pause";
      title = npcRow.name + (nearby.length > 0 ? " meets other locals" : " spends time alone");
      description = nearby.length > 0
        ? "shared time with " + nearby.map((other) => other.name).join(", ") + "; familiarity and trust may grow"
        : "waited at the usual meeting place, but nobody was nearby";
      eventType = "social-interaction";
      break;
    }
  }

  tx.update(worldNpcs).set({
    locationId,
    activity,
    nextActionAt: clockHour + 1,
    payload: JSON.stringify(state),
    updatedAt: now,
  }).where(eq(worldNpcs.id, npcRow.id)).run();

  recordWorldEventTx(tx, {
    worldId,
    locationId,
    eventType,
    title,
    description,
    clockHour,
    actorNpcIds: [npcRow.id],
    now,
  });

}
