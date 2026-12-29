import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";
import * as schema from "@/server/db/schema";
import { acquireWorldSchedulerLock, releaseWorldSchedulerLock, renewWorldSchedulerLock } from "@/server/game/world/scheduler-lock";
import type { getDatabase } from "@/server/db";

const clients: Database.Database[] = [];
function createDb(): ReturnType<typeof getDatabase> {
  const client = new Database(":memory:");
  clients.push(client);
  client.exec('CREATE TABLE app_metadata ("key" TEXT PRIMARY KEY, "value" TEXT NOT NULL, "updated_at" INTEGER NOT NULL)');
  return drizzle(client, { schema }) as ReturnType<typeof getDatabase>;
}

afterEach(() => {
  for (const client of clients.splice(0)) client.close();
});

describe("persistent world scheduler lease", () => {
  it("renews a live lease for its owner and prevents another owner from acquiring it", () => {
    const db = createDb();
    const start = new Date("2026-12-29T00:00:00.000Z");
    expect(acquireWorldSchedulerLock("owner-a", db, start, 1_000)).toBe(true);
    expect(renewWorldSchedulerLock("owner-a", db, new Date(start.getTime() + 500), 2_000)).toBe(true);
    expect(acquireWorldSchedulerLock("owner-b", db, new Date(start.getTime() + 1_000), 1_000)).toBe(false);
    releaseWorldSchedulerLock("owner-a", db);
    expect(acquireWorldSchedulerLock("owner-b", db, new Date(start.getTime() + 1_000), 1_000)).toBe(true);
  });

  it("does not allow an expired owner to resurrect its lease", () => {
    const db = createDb();
    const start = new Date("2026-12-29T00:00:00.000Z");
    expect(acquireWorldSchedulerLock("owner-a", db, start, 1_000)).toBe(true);
    expect(renewWorldSchedulerLock("owner-a", db, new Date(start.getTime() + 1_001), 1_000)).toBe(false);
    expect(acquireWorldSchedulerLock("owner-b", db, new Date(start.getTime() + 1_001), 1_000)).toBe(true);
    expect(renewWorldSchedulerLock("owner-a", db, new Date(start.getTime() + 1_002), 1_000)).toBe(false);
  });
});
