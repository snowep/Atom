import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDatabase } from "@/server/db";
import { characterNpcRelationships } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;
export type RelationshipTransaction = Parameters<Parameters<GameDatabase["transaction"]>[0]>[0];

export const DAILY_NPC_RELATIONSHIP_GAIN_CAP = 3;

/**
 * Positive affinity/trust gains are independently capped per NPC and game day.
 * Negative effects are never suppressed by the cap.
 */
export function adjustNpcRelationshipTx(
  tx: RelationshipTransaction,
  characterId: string,
  npcId: string,
  affinityDelta: number,
  trustDelta: number,
  gameDay: number,
  now: Date,
): void {
  if (!Number.isSafeInteger(gameDay) || gameDay < 0) {
    throw new RangeError("The NPC relationship game day must be a non-negative integer.");
  }
  if (!Number.isSafeInteger(affinityDelta) || !Number.isSafeInteger(trustDelta)) {
    throw new RangeError("NPC relationship changes must be integers.");
  }

  const existing = tx.select().from(characterNpcRelationships).where(and(
    eq(characterNpcRelationships.characterId, characterId),
    eq(characterNpcRelationships.npcId, npcId),
  )).get();

  const sameDay = existing?.gainDay === gameDay;
  const affinityGainToday = sameDay ? existing.affinityGainToday : 0;
  const trustGainToday = sameDay ? existing.trustGainToday : 0;
  const allowedAffinityGain = affinityDelta > 0
    ? Math.min(affinityDelta, Math.max(0, DAILY_NPC_RELATIONSHIP_GAIN_CAP - affinityGainToday))
    : affinityDelta;
  const allowedTrustGain = trustDelta > 0
    ? Math.min(trustDelta, Math.max(0, DAILY_NPC_RELATIONSHIP_GAIN_CAP - trustGainToday))
    : trustDelta;
  const nextAffinityGainToday = affinityGainToday + Math.max(0, allowedAffinityGain);
  const nextTrustGainToday = trustGainToday + Math.max(0, allowedTrustGain);

  if (existing) {
    tx.update(characterNpcRelationships).set({
      affinity: Math.max(-100, Math.min(100, existing.affinity + allowedAffinityGain)),
      trust: Math.max(-100, Math.min(100, existing.trust + allowedTrustGain)),
      gainDay: gameDay,
      affinityGainToday: nextAffinityGainToday,
      trustGainToday: nextTrustGainToday,
      updatedAt: now,
    }).where(eq(characterNpcRelationships.id, existing.id)).run();
    return;
  }

  tx.insert(characterNpcRelationships).values({
    id: randomUUID(),
    characterId,
    npcId,
    affinity: Math.max(-100, Math.min(100, allowedAffinityGain)),
    trust: Math.max(-100, Math.min(100, allowedTrustGain)),
    gainDay: gameDay,
    affinityGainToday: nextAffinityGainToday,
    trustGainToday: nextTrustGainToday,
    updatedAt: now,
  }).run();
}
