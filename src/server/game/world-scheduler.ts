import { catchUpWorld, ensureWorld } from "@/server/game/world";

type WorldSchedulerGlobal = typeof globalThis & {
  __atomWorldScheduler?: NodeJS.Timeout;
  __atomWorldSchedulerRunning?: boolean;
};

const schedulerGlobal = globalThis as WorldSchedulerGlobal;
const SCHEDULER_INTERVAL_MS = 60_000;

/** Prevent overlapping simulation ticks within the local Node process. */
function runScheduledTick(initialize = false): void {
  if (schedulerGlobal.__atomWorldSchedulerRunning) return;
  schedulerGlobal.__atomWorldSchedulerRunning = true;
  try {
    if (initialize) ensureWorld();
    catchUpWorld();
  } catch (error) {
    console.error(
      initialize
        ? "[Atom world] Unable to initialize or catch up the living world."
        : "[Atom world] Background simulation tick failed.",
      error,
    );
  } finally {
    schedulerGlobal.__atomWorldSchedulerRunning = false;
  }
}

/** Run world-hour catch-up in the local Node process, independent of browser requests. */
export function startWorldScheduler(): void {
  if (schedulerGlobal.__atomWorldScheduler) return;

  runScheduledTick(true);
  const timer = setInterval(() => runScheduledTick(), SCHEDULER_INTERVAL_MS);
  timer.unref();
  schedulerGlobal.__atomWorldScheduler = timer;
}
