import type { APIRequestContext } from "@playwright/test";

type WorldResponse = {
  world: {
    world: { clockHour: number };
    npcs: Array<{ id: string; locationId: string }>;
  };
};

/**
 * NPCs move on the shared world clock. Put the herbalist back in Kaifeng at
 * her authored evening return time before tests that require her presence.
 * This keeps the browser suite independent of earlier tests that advance time.
 */
export async function ensureNpcAtLocation(
  request: APIRequestContext,
  npcId: string,
  locationId: string,
  origin: string,
): Promise<void> {
  const initialResponse = await request.get("/api/world");
  if (!initialResponse.ok()) {
    throw new Error("Could not load the world before arranging the NPC test state.");
  }
  const initial = await initialResponse.json() as WorldResponse;
  const npc = initial.world.npcs.find((entry) => entry.id === npcId);
  if (!npc) throw new Error("The required NPC is missing from the seeded world.");
  const currentHour = initial.world.world.clockHour;
  const hourOfDay = currentHour % 24;
  if (hourOfDay === 19 && npc.locationId === locationId) return;

  let hoursUntilEveningReturn = (19 - hourOfDay + 24) % 24;
  if (hoursUntilEveningReturn === 0) hoursUntilEveningReturn = 24;

  const advanceResponse = await request.post("/api/world/advance", {
    data: { hours: hoursUntilEveningReturn },
    headers: { Origin: origin, "Sec-Fetch-Site": "same-origin" },
  });
  if (!advanceResponse.ok()) {
    throw new Error("Could not advance the world to the herbalist's authored return time.");
  }

  const updatedResponse = await request.get("/api/world");
  if (!updatedResponse.ok()) {
    throw new Error("Could not verify the NPC location after advancing the world.");
  }
  const updated = await updatedResponse.json() as WorldResponse;
  const updatedNpc = updated.world.npcs.find((entry) => entry.id === npcId);
  if (updatedNpc?.locationId !== locationId) {
    throw new Error("The herbalist did not return to the expected location at the authored schedule time.");
  }
}
