import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WorldFactionStateSchema, WorldNpcStateSchema, WORLD_ID } from "@/game/world/types";
import { closeDatabase, getDatabase } from "@/server/db";
import {
  worldEvents,
  worldFactions,
  worldMarkets,
  worldMemories,
  worldNpcs,
  worldRelationships,
  worldResources,
} from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { ensureWorld, recordObservedWorldEvent } from "@/server/game/world";
import { runNpcAction, spreadLocalRumors } from "@/server/game/world/npc-behavior";

let dataDirectory = "";
beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-npc-simulation-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
  ensureWorld(getDatabase(), new Date("2026-12-28T00:00:00.000Z"));
});
afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

function runAction(npcId: string, clockHour: number): void {
  const db = getDatabase();
  const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, npcId)).get();
  if (!npc) throw new Error("NPC fixture not found: " + npcId);
  db.transaction((tx) => runNpcAction(
    tx,
    WORLD_ID,
    "atom-npc-test-seed",
    clockHour,
    npc,
    new Date("2026-12-28T12:00:00.000Z"),
  ));
}

function readNpc(npcId: string) {
  const npc = getDatabase().select().from(worldNpcs).where(eq(worldNpcs.id, npcId)).get();
  if (!npc) throw new Error("NPC fixture not found: " + npcId);
  return { ...npc, state: WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown) };
}

describe("authoritative NPC simulation actions", () => {
  it("trains a scheduled martial disciple and records a world event", () => {
    const db = getDatabase();
    const before = readNpc("npc-shen-rui");
    const factionBefore = db.select().from(worldFactions)
      .where(eq(worldFactions.id, "faction-iron-crane")).get();
    if (!factionBefore) throw new Error("Iron Crane faction fixture not found.");
    const beforeFactionState = WorldFactionStateSchema.parse(JSON.parse(factionBefore.payload) as unknown);
    runAction("npc-shen-rui", 6);
    const after = readNpc("npc-shen-rui");
    const factionAfter = db.select().from(worldFactions)
      .where(eq(worldFactions.id, "faction-iron-crane")).get();
    if (!factionAfter) throw new Error("Iron Crane faction fixture disappeared.");
    const afterFactionState = WorldFactionStateSchema.parse(JSON.parse(factionAfter.payload) as unknown);
    expect(afterFactionState.influence).toBe(beforeFactionState.influence + 1);
    expect(after.state.skills.martial).toBe(before.state.skills.martial + 1);
    expect(after.state.goal.progress).toBe(before.state.goal.progress + 1);
    expect(after.activity).toContain("Practising");
    expect(getDatabase().select().from(worldEvents)
      .where(eq(worldEvents.eventType, "npc-training")).all().length).toBeGreaterThan(0);
  });

  it("travels only along the scheduled connected route", () => {
    runAction("npc-chen-wei", 7);
    const after = readNpc("npc-chen-wei");
    expect(after.locationId).toBe("loc-jade-river");
    expect(after.activity).toContain("Travelling");
    expect(after.nextActionAt).toBe(8);
  });

  it("restores fatigue and replenishes qi during a rest schedule", () => {
    const before = readNpc("npc-old-du");
    runAction("npc-old-du", 23);
    const after = readNpc("npc-old-du");
    expect(after.state.needs.fatigue).toBeLessThan(before.state.needs.fatigue);
    expect(after.state.needs.qi).toBeGreaterThan(before.state.needs.qi);
    expect(after.activity).toContain("Resting");
  });

  it("works, increases profession mastery and contributes to market stock and faction treasury", () => {
    const db = getDatabase();
    const before = readNpc("npc-li-xue");
    const factionBefore = db.select().from(worldFactions)
      .where(eq(worldFactions.id, "faction-jade-ledger")).get();
    if (!factionBefore) throw new Error("Jade Ledger faction fixture not found.");
    const beforeFactionState = WorldFactionStateSchema.parse(JSON.parse(factionBefore.payload) as unknown);
    const herbMarketBefore = db.select().from(worldMarkets)
      .where(eq(worldMarkets.id, "market-kaifeng-herbs")).get();
    if (!herbMarketBefore) throw new Error("Herb market fixture not found.");
    runAction("npc-li-xue", 8);
    const after = readNpc("npc-li-xue");
    const herbMarketAfter = db.select().from(worldMarkets)
      .where(eq(worldMarkets.id, "market-kaifeng-herbs")).get();
    const factionAfter = db.select().from(worldFactions)
      .where(eq(worldFactions.id, "faction-jade-ledger")).get();
    if (!factionAfter) throw new Error("Jade Ledger faction fixture disappeared.");
    const afterFactionState = WorldFactionStateSchema.parse(JSON.parse(factionAfter.payload) as unknown);
    expect(afterFactionState.treasury).toBe(beforeFactionState.treasury + 1);
    expect(after.state.skills.profession).toBe(before.state.skills.profession + 1);
    expect(after.state.needs.wealth).toBe(before.state.needs.wealth + 1);
    expect(after.state.inventory["wild-herb"]).toBe(3);
    expect(herbMarketAfter?.stock).toBe(herbMarketBefore.stock + 1);
    expect(after.activity).toContain("Working");
  });

  it("gathers a local resource into NPC inventory and reduces node stock", () => {
    const db = getDatabase();
    const inventoryBefore = Object.values(readNpc("npc-li-xue").state.inventory)
      .reduce((sum, quantity) => sum + quantity, 0);
    db.update(worldNpcs).set({ locationId: "loc-bamboo-grove" })
      .where(eq(worldNpcs.id, "npc-li-xue")).run();
    const resourceBefore = db.select().from(worldResources)
      .where(eq(worldResources.id, "resource-grove-wild-herb")).get();
    if (!resourceBefore) throw new Error("Resource fixture not found.");
    runAction("npc-li-xue", 16);
    const after = readNpc("npc-li-xue");
    const resourceAfter = db.select().from(worldResources)
      .where(eq(worldResources.id, resourceBefore.id)).get();
    expect(Object.values(after.state.inventory).reduce((sum, quantity) => sum + quantity, 0))
      .toBeGreaterThan(inventoryBefore);
    expect(resourceAfter?.quantity).toBeLessThan(resourceBefore.quantity);
    expect(after.activity).toContain("Gathering");
  });

  it("consumes carried rations when an NPC becomes hungry", () => {
    const db = getDatabase();
    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-chen-wei")).get();
    if (!npc) throw new Error("NPC fixture not found: npc-chen-wei");
    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.schedule = [];
    state.needs = { ...state.needs, hunger: 90, fatigue: 0, qi: 100 };
    state.inventory = { rations: 1 };
    db.update(worldNpcs).set({ payload: JSON.stringify(state) })
      .where(eq(worldNpcs.id, npc.id)).run();

    runAction("npc-chen-wei", 13);
    const after = readNpc("npc-chen-wei");
    expect(after.state.needs.hunger).toBeLessThan(90);
    expect(after.state.inventory.rations).toBe(0);
    expect(after.activity).toContain("Eating");
    expect(db.select().from(worldEvents)
      .where(eq(worldEvents.eventType, "npc-meal")).all().length).toBeGreaterThan(0);
  });

  it("buys food from the NPC's local market and moves real market stock", () => {
    const db = getDatabase();
    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-shen-rui")).get();
    const market = db.select().from(worldMarkets)
      .where(eq(worldMarkets.id, "market-peak-rations")).get();
    if (!npc || !market) throw new Error("Peak NPC or food market fixture was not seeded.");
    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.schedule = [];
    state.needs = { ...state.needs, hunger: 90, fatigue: 0, qi: 100, wealth: 50 };
    state.inventory = {};
    db.update(worldNpcs).set({
      locationId: "loc-azure-peak",
      payload: JSON.stringify(state),
    }).where(eq(worldNpcs.id, npc.id)).run();

    runAction("npc-shen-rui", 14);
    const after = readNpc("npc-shen-rui");
    const updatedMarket = db.select().from(worldMarkets)
      .where(eq(worldMarkets.id, market.id)).get();
    expect(after.state.needs.hunger).toBeLessThan(90);
    expect(after.state.needs.wealth).toBeLessThan(50);
    expect(updatedMarket?.stock).toBe(market.stock - 1);
    expect(db.select().from(worldEvents)
      .where(eq(worldEvents.eventType, "npc-market-purchase")).all().length).toBeGreaterThan(0);
  });

  it("records a persistent local food-shortage event when no affordable food exists", () => {
    const db = getDatabase();
    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-old-du")).get();
    const market = db.select().from(worldMarkets)
      .where(eq(worldMarkets.id, "market-peak-rations")).get();
    if (!npc || !market) throw new Error("NPC or food market fixture was not seeded.");
    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.schedule = [];
    state.needs = { ...state.needs, hunger: 99, fatigue: 0, qi: 100, wealth: 0 };
    state.goal = { ...state.goal, kind: "work", targetLocationId: null };
    state.schedule = [{ hour: 15, action: "work" }];
    state.inventory = {};
    db.update(worldNpcs).set({
      locationId: "loc-azure-peak",
      payload: JSON.stringify(state),
    }).where(eq(worldNpcs.id, npc.id)).run();
    expect(market.stock).toBeGreaterThan(0);

    runAction("npc-old-du", 15);
    const after = readNpc("npc-old-du");
    const marketAfter = db.select().from(worldMarkets).where(eq(worldMarkets.id, market.id)).get();
    const shortage = db.select().from(worldEvents).where(eq(worldEvents.eventType, "food-shortage")).all();
    expect(shortage.some((event) => event.locationId === "loc-azure-peak")).toBe(true);
    expect(after.activity).toContain("Working as");
    expect(marketAfter?.stock).toBe(market.stock);
    const blockedWork = db.select().from(worldEvents)
      .where(eq(worldEvents.title, "Old Du works")).all();
    expect(blockedWork.some((event) => event.description.includes("lacked 1 river fish"))).toBe(true);
  });

  it("supplies profession-specific goods rather than an arbitrary market row", () => {
    const db = getDatabase();
    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-old-du")).get();
    const rations = db.select().from(worldMarkets)
      .where(eq(worldMarkets.id, "market-kaifeng-rations")).get();
    const tea = db.select().from(worldMarkets)
      .where(eq(worldMarkets.id, "market-kaifeng-tea")).get();
    if (!npc || !rations || !tea) throw new Error("Innkeeper or market fixtures were not seeded.");
    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.schedule = [
      { hour: 12, action: "socialize" },
      { hour: 17, action: "work" },
    ];
    state.needs = { ...state.needs, hunger: 0, fatigue: 0 };
    state.inventory = { "river-fish": 5, "river-tea": 3 };
    db.update(worldNpcs).set({ locationId: "loc-kaifeng", payload: JSON.stringify(state) })
      .where(eq(worldNpcs.id, npc.id)).run();

    runAction("npc-old-du", 17);
    const after = readNpc("npc-old-du");
    const updatedRations = db.select().from(worldMarkets).where(eq(worldMarkets.id, rations.id)).get();
    const updatedTea = db.select().from(worldMarkets).where(eq(worldMarkets.id, tea.id)).get();
    expect(updatedRations?.stock).toBe(rations.stock + 2);
    expect(updatedTea?.stock).toBe(tea.stock);
    expect(after.state.inventory["river-fish"]).toBe(4);
    expect(after.state.inventory["river-tea"]).toBe(2);
  });

  it("lets the blacksmith gather iron sand, then consumes it to stock the city forge", () => {
    const db = getDatabase();
    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-bao-ren")).get();
    const resource = db.select().from(worldResources).where(eq(worldResources.id, "resource-river-iron-sand")).get();
    const ingots = db.select().from(worldMarkets).where(eq(worldMarkets.id, "market-kaifeng-iron")).get();
    if (!npc || !resource || !ingots) throw new Error("Blacksmith supply-chain fixtures were not seeded.");

    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.schedule = [
      { hour: 14, action: "gather" },
      { hour: 15, action: "gather" },
      { hour: 16, action: "travel", locationId: "loc-kaifeng" },
      { hour: 17, action: "work" },
    ];
    state.needs = { ...state.needs, hunger: 0, fatigue: 0, wealth: 50 };
    state.inventory = {};
    db.update(worldNpcs).set({
      locationId: "loc-jade-river",
      payload: JSON.stringify(state),
    }).where(eq(worldNpcs.id, npc.id)).run();

    runAction("npc-bao-ren", 14);
    runAction("npc-bao-ren", 15);
    expect(readNpc("npc-bao-ren").state.inventory["iron-sand"]).toBe(2);
    runAction("npc-bao-ren", 16);
    runAction("npc-bao-ren", 17);

    const after = readNpc("npc-bao-ren");
    const resourceAfter = db.select().from(worldResources).where(eq(worldResources.id, resource.id)).get();
    const ingotsAfter = db.select().from(worldMarkets).where(eq(worldMarkets.id, ingots.id)).get();
    expect(after.locationId).toBe("loc-kaifeng");
    expect(after.state.inventory["iron-sand"] ?? 0).toBe(0);
    expect(ingotsAfter?.stock).toBe(ingots.stock + 1);
    expect(resourceAfter?.quantity).toBe(resource.quantity - 2);
  });

  it("lets the fisher replenish the river market only after catching fish", () => {
    const db = getDatabase();
    const npc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-yu-lin")).get();
    const resource = db.select().from(worldResources).where(eq(worldResources.id, "resource-river-fish")).get();
    const fishMarket = db.select().from(worldMarkets).where(eq(worldMarkets.id, "market-river-fish")).get();
    if (!npc || !resource || !fishMarket) throw new Error("Fisher supply-chain fixtures were not seeded.");

    const state = WorldNpcStateSchema.parse(JSON.parse(npc.payload) as unknown);
    state.schedule = [
      { hour: 13, action: "gather" },
      { hour: 14, action: "work" },
      { hour: 15, action: "work" },
    ];
    state.needs = { ...state.needs, hunger: 0, fatigue: 0, wealth: 50 };
    state.inventory = {};
    db.update(worldNpcs).set({ payload: JSON.stringify(state) })
      .where(eq(worldNpcs.id, npc.id)).run();

    runAction("npc-yu-lin", 13);
    expect(readNpc("npc-yu-lin").state.inventory["river-fish"]).toBe(1);
    runAction("npc-yu-lin", 14);
    const afterProduction = readNpc("npc-yu-lin");
    const resourceAfter = db.select().from(worldResources).where(eq(worldResources.id, resource.id)).get();
    const marketAfter = db.select().from(worldMarkets).where(eq(worldMarkets.id, fishMarket.id)).get();
    expect(afterProduction.state.inventory["river-fish"] ?? 0).toBe(0);
    expect(resourceAfter?.quantity).toBe(resource.quantity - 1);
    expect(marketAfter?.stock).toBe(fishMarket.stock + 1);

    runAction("npc-yu-lin", 15);
    const afterBlockedShift = readNpc("npc-yu-lin");
    expect(afterBlockedShift.state.inventory["river-fish"] ?? 0).toBe(0);
    const marketAfterBlocked = db.select().from(worldMarkets).where(eq(worldMarkets.id, fishMarket.id)).get();
    expect(marketAfterBlocked?.stock).toBe(fishMarket.stock + 1);
  });

  it("spreads a witnessed event to more than one sociable NPC after the witness travels", () => {
    const db = getDatabase();
    const source = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-li-xue")).get();
    const firstListener = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-chen-wei")).get();
    const secondListener = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-old-du")).get();
    const thirdNpc = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-shen-rui")).get();
    if (!source || !firstListener || !secondListener || !thirdNpc) throw new Error("Rumor fixtures were not seeded.");

    const sourceState = WorldNpcStateSchema.parse(JSON.parse(source.payload) as unknown);
    const firstState = WorldNpcStateSchema.parse(JSON.parse(firstListener.payload) as unknown);
    firstState.personality.sociability = 70;
    db.update(worldNpcs).set({ locationId: "loc-azure-peak" })
      .where(eq(worldNpcs.id, thirdNpc.id)).run();
    db.update(worldNpcs).set({ locationId: "loc-azure-peak", payload: JSON.stringify(sourceState) })
      .where(eq(worldNpcs.id, source.id)).run();
    db.update(worldNpcs).set({ locationId: "loc-kaifeng", payload: JSON.stringify(firstState) })
      .where(eq(worldNpcs.id, firstListener.id)).run();
    db.update(worldNpcs).set({ locationId: "loc-kaifeng" })
      .where(eq(worldNpcs.id, secondListener.id)).run();

    const eventId = recordObservedWorldEvent({
      worldId: WORLD_ID,
      locationId: "loc-azure-peak",
      eventType: "test-travelling-rumor",
      title: "A hidden cache was discovered",
      description: "Li Xue found an abandoned medicinal cache.",
      clockHour: 1000,
      actorNpcIds: [source.id],
      now: new Date("2026-12-28T14:00:00.000Z"),
    }, db);

    db.update(worldNpcs).set({ locationId: "loc-kaifeng" })
      .where(eq(worldNpcs.id, source.id)).run();
    db.transaction((tx) => spreadLocalRumors(
      tx,
      WORLD_ID,
      1001,
      new Date("2026-12-28T15:00:00.000Z"),
    ));

    const rumors = db.select().from(worldMemories)
      .where(eq(worldMemories.eventId, eventId)).all()
      .filter((memory) => memory.knowledgeKind === "rumor");
    expect(rumors).toHaveLength(2);
    expect(new Set(rumors.map((memory) => memory.npcId)).size).toBe(2);
  });

  it("creates directional relationship records during scheduled social activity", () => {
    const db = getDatabase();
    const host = db.select().from(worldNpcs).where(eq(worldNpcs.id, "npc-old-du")).get();
    if (!host) throw new Error("NPC fixture not found: npc-old-du");
    // Social interaction only forms relationships with NPCs at the same location.
    db.update(worldNpcs).set({ locationId: host.locationId })
      .where(eq(worldNpcs.id, "npc-shen-rui")).run();

    runAction("npc-old-du", 12);
    expect(db.select().from(worldRelationships)
      .where(eq(worldRelationships.fromNpcId, "npc-old-du")).all().length).toBeGreaterThan(0);
    expect(readNpc("npc-old-du").activity).toContain("Talking with other locals");
  });
});
