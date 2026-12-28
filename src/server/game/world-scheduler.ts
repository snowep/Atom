import { catchUpWorld, ensureWorld } from "@/server/game/world";
import { logEvent } from "@/server/logging";

type WorldSchedulerGlobal = typeof globalThis & {
  __atomWorldScheduler?: NodeJS.Timeout;
  __atomWorldSchedulerRunning?: boolean;
};

const schedulerGlobal = globalThis as WorldSchedulerGlobal;
const SCHEDULER_INTERVAL_MS = 60_000;

/** Prevent overlapping simulation ticks within the local Node process. */
function runScheduledTick(initialize = false): void {
  if (schedulerGlobal.__atomWorldSchedulerRunning) {
    logEvent("debug", "world.scheduler.tick_skipped", { reason: "tick_already_running" });
    return;
  }

  schedulerGlobal.__atomWorldSchedulerRunning = true;
  try {
    if (initialize) ensureWorld();
    catchUpWorld();
    logEvent("debug", "world.scheduler.tick_completed", { initialize });
  } catch (error) {
    logEvent(
      "error",
      initialize ? "world.scheduler.initialization_failed" : "world.scheduler.tick_failed",
      { initialize },
      error,
    );
  } finally {
    schedulerGlobal.__atomWorldSchedulerRunning = false;
  }
}

/** Run world-hour catch-up in the local Node process, independent of browser requests. */
export function startWorldScheduler(): void {
  if (schedulerGlobal.__atomWorldScheduler) return;

  logEvent("info", "world.scheduler.started", { intervalMs: SCHEDULER_INTERVAL_MS });
  runScheduledTick(true);
  const timer = setInterval(() => runScheduledTick(), SCHEDULER_INTERVAL_MS);
  timer.unref();
  schedulerGlobal.__atomWorldScheduler = timer;
}
