import { randomUUID } from "node:crypto";
import { catchUpWorld, ensureWorld } from "@/server/game/world";
import { getDatabase } from "@/server/db";
import { logEvent } from "@/server/logging";
import {
  acquireWorldSchedulerLock,
  releaseWorldSchedulerLock,
  renewWorldSchedulerLock,
} from "@/server/game/world/scheduler-lock";

type WorldSchedulerGlobal = typeof globalThis & {
  __atomWorldScheduler?: NodeJS.Timeout;
  __atomWorldSchedulerRunning?: boolean;
};

const schedulerGlobal = globalThis as WorldSchedulerGlobal;
const SCHEDULER_INTERVAL_MS = 60_000;

export function runWorldSchedulerTick(initialize = false): void {
  if (schedulerGlobal.__atomWorldSchedulerRunning) {
    logEvent("debug", "world.scheduler.tick_skipped", { reason: "tick_already_running" });
    return;
  }

  schedulerGlobal.__atomWorldSchedulerRunning = true;
  const ownerToken = randomUUID();
  let db: ReturnType<typeof getDatabase> | null = null;
  let lockAcquired = false;
  try {
    db = getDatabase();
    lockAcquired = acquireWorldSchedulerLock(ownerToken, db);
    if (!lockAcquired) {
      logEvent("debug", "world.scheduler.tick_skipped", { reason: "scheduler_lock_held" });
      return;
    }
    if (!renewWorldSchedulerLock(ownerToken, db)) {
      throw new Error("World scheduler lease could not be renewed before simulation.");
    }
    if (initialize) ensureWorld(db);
    catchUpWorld(db, new Date(), ownerToken);
    if (!renewWorldSchedulerLock(ownerToken, db)) {
      throw new Error("World scheduler lease ownership was lost during simulation.");
    }
    logEvent("debug", "world.scheduler.tick_completed", { initialize });
  } catch (error) {
    logEvent(
      "error",
      initialize ? "world.scheduler.initialization_failed" : "world.scheduler.tick_failed",
      { initialize },
      error,
    );
  } finally {
    try {
      if (db && lockAcquired) releaseWorldSchedulerLock(ownerToken, db);
    } finally {
      schedulerGlobal.__atomWorldSchedulerRunning = false;
    }
  }
}

export function startWorldScheduler(): void {
  if (schedulerGlobal.__atomWorldScheduler) return;

  logEvent("info", "world.scheduler.started", { intervalMs: SCHEDULER_INTERVAL_MS });
  runWorldSchedulerTick(true);
  const timer = setInterval(() => runWorldSchedulerTick(), SCHEDULER_INTERVAL_MS);
  timer.unref();
  schedulerGlobal.__atomWorldScheduler = timer;
}
