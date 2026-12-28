export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startWorldScheduler } = await import("./src/server/game/world-scheduler");
  startWorldScheduler();
}
