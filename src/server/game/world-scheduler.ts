import { catchUpWorld, ensureWorld } from "@/server/game/world";

type WorldSchedulerGlobal = typeof globalThis & {
  __atomWorldScheduler?: NodeJS.Timeout;
};

const schedulerGlobal = globalThis as WorldSchedulerGlobal;
const SCHEDULER_INTERVAL_MS = 60_000;

/** Run world-hour catch-up in the local Node process, independent of browser requests. */
export function startWorldScheduler(): void {
  if (schedulerGlobal.__atomWorldScheduler) return;

  try {
    ensureWorld();
    catchUpWorld();
  } catch (error) {
    console.error("[Atom world] Unable to initialize or catch up the living world.", error);
  }

  const timer = setInterval(() => {
    try {
      catchUpWorld();
    } catch (error) {
      console.error("[Atom world] Background simulation tick failed.", error);
    }
  }, SCHEDULER_INTERVAL_MS);

  timer.unref();
  schedulerGlobal.__atomWorldScheduler = timer;
}
