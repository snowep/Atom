import { eq } from "drizzle-orm";
import { calculateMarketPrice } from "@/game/world/simulation";
import { getDatabase } from "@/server/db";
import { worldMarkets } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;
type GameTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];
type MarketRow = typeof worldMarkets.$inferSelect;

function getMarketForLocation(tx: GameTransaction, locationId: string): MarketRow | undefined {
  return tx.select().from(worldMarkets).where(eq(worldMarkets.locationId, locationId)).get();
}

export function updateMarketAfterWork(tx: GameTransaction, locationId: string, now: Date): void {
  const market = getMarketForLocation(tx, locationId);
  if (!market) return;
  const stock = Math.min(9999, market.stock + 1);
  const supply = Math.min(1000, market.supply + 1);
  tx.update(worldMarkets).set({
    stock,
    supply,
    currentPrice: calculateMarketPrice(market.basePrice, supply, market.demand),
    updatedAt: now,
  }).where(eq(worldMarkets.id, market.id)).run();
}
