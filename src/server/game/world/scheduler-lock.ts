import { and, eq, sql } from "drizzle-orm";
import { getDatabase } from "@/server/db";
import { appMetadata } from "@/server/db/schema";

type GameDatabase = ReturnType<typeof getDatabase>;

const LOCK_KEY = "world_scheduler_lock";
export const WORLD_SCHEDULER_LOCK_LEASE_MS = 30 * 60 * 1000;

function validateLease(leaseMs: number): void {
  if (!Number.isSafeInteger(leaseMs) || leaseMs < 1 || leaseMs > 24 * 60 * 60 * 1000) {
    throw new RangeError("Scheduler lock lease must be between 1 ms and 24 hours.");
  }
}

export function acquireWorldSchedulerLock(
  ownerToken: string,
  db: GameDatabase = getDatabase(),
  now = new Date(),
  leaseMs = WORLD_SCHEDULER_LOCK_LEASE_MS,
): boolean {
  if (!ownerToken || ownerToken.length > 128) {
    throw new RangeError("Scheduler lock owner token must contain 1–128 characters.");
  }
  validateLease(leaseMs);
  const expiresAt = now.getTime() + leaseMs;
  db.run(sql`INSERT INTO app_metadata ("key", "value", "updated_at")
    VALUES (${LOCK_KEY}, ${ownerToken}, ${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET
      "value" = excluded."value",
      "updated_at" = excluded."updated_at"
    WHERE app_metadata."updated_at" <= ${now.getTime()}`);
  const lock = db.select().from(appMetadata).where(eq(appMetadata.key, LOCK_KEY)).get();
  return lock?.value === ownerToken && lock.updatedAt.getTime() === expiresAt;
}

/** Extend only a still-live lease owned by this scheduler; expired owners cannot resurrect it. */
export function renewWorldSchedulerLock(
  ownerToken: string,
  db: GameDatabase = getDatabase(),
  now = new Date(),
  leaseMs = WORLD_SCHEDULER_LOCK_LEASE_MS,
): boolean {
  if (!ownerToken || ownerToken.length > 128) {
    throw new RangeError("Scheduler lock owner token must contain 1–128 characters.");
  }
  validateLease(leaseMs);
  const expiresAt = now.getTime() + leaseMs;
  db.update(appMetadata)
    .set({ updatedAt: new Date(expiresAt) })
    .where(and(
      eq(appMetadata.key, LOCK_KEY),
      eq(appMetadata.value, ownerToken),
      sql`${appMetadata.updatedAt} > ${now.getTime()}`,
    ))
    .run();
  const lock = db.select().from(appMetadata).where(eq(appMetadata.key, LOCK_KEY)).get();
  return lock?.value === ownerToken && lock.updatedAt.getTime() === expiresAt;
}

export function releaseWorldSchedulerLock(
  ownerToken: string,
  db: GameDatabase = getDatabase(),
): void {
  db.delete(appMetadata).where(and(
    eq(appMetadata.key, LOCK_KEY),
    eq(appMetadata.value, ownerToken),
  )).run();
}
