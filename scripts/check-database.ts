import { sql } from "drizzle-orm";
import { closeDatabase, getDatabase, getDatabasePath } from "../src/server/db";

try {
  const result = getDatabase().get(sql`SELECT 1 AS ok`) as { ok: number } | undefined;
  if (result?.ok !== 1) throw new Error("SQLite verification query failed.");
  process.stdout.write("SQLite is ready: " + getDatabasePath() + "\n");
} finally {
  closeDatabase();
}
