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
  if (npc.locationId === locationId) return;

  const hourOfDay = initial.world.world.clockHour % 24;
  const hoursUntilEveningReturn = hourOfDay < 19 ? 19 - hourOfDay : 1;

  async function advanceHours(hours: number): Promise<void> {
    const response = await request.post("/api/world/advance", {
      data: { hours },
      headers: { Origin: origin, "Sec-Fetch-Site": "same-origin" },
    });
    if (!response.ok()) {
      throw new Error("Could not advance the world while arranging the NPC test state.");
    }
  }

  async function readNpcLocation(): Promise<string> {
    const response = await request.get("/api/world");
    if (!response.ok()) {
      throw new Error("Could not verify the NPC location after advancing the world.");
    }
    const updated = await response.json() as WorldResponse;
    const updatedNpc = updated.world.npcs.find((entry) => entry.id === npcId);
    if (!updatedNpc) throw new Error("The required NPC disappeared during test setup.");
    return updatedNpc.locationId;
  }

  // The 19:00 schedule entry starts the return trip. Bounded multi-hop travel
  // can require several further world ticks before the NPC reaches the city.
  await advanceHours(hoursUntilEveningReturn);
  let currentLocationId = await readNpcLocation();
  for (let hour = 0; currentLocationId !== locationId && hour < 8; hour += 1) {
    await advanceHours(1);
    currentLocationId = await readNpcLocation();
  }

  if (currentLocationId !== locationId) {
    throw new Error("The herbalist did not complete her scheduled return journey to the expected location.");
  }
}


/** Restore a deterministic resource fixture for browser tests after prior world ticks. */
export async function ensureResourceQuantity(
  request: APIRequestContext,
  resourceId: string,
  quantity: number,
  origin: string,
): Promise<void> {
  const response = await request.post("/api/test-fixtures/world-resource", {
    data: { resourceId, quantity },
    headers: { Origin: origin, "Sec-Fetch-Site": "same-origin" },
  });
  if (!response.ok()) {
    throw new Error("Could not prepare the resource node for the browser test.");
  }
}
