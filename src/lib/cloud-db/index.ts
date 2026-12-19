import postgres from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { cloudSchema } from "./schema";

type CloudDatabase = {
  client: ReturnType<typeof postgres>;
  db: PostgresJsDatabase<typeof cloudSchema>;
};

const globalCloudDatabase = globalThis as typeof globalThis & {
  __jianghuCloudDatabase?: CloudDatabase;
};

export function getCloudDatabase(): CloudDatabase {
  if (globalCloudDatabase.__jianghuCloudDatabase) return globalCloudDatabase.__jianghuCloudDatabase;
  const connectionString = process.env.AUTH_DRIZZLE_URL;
  if (!connectionString) throw new Error("AUTH_DRIZZLE_URL is required for cloud accounts.");
  const client = postgres(connectionString, { max: 10, prepare: false });
  const db = drizzle(client, { schema: cloudSchema });
  globalCloudDatabase.__jianghuCloudDatabase = { client, db };
  return globalCloudDatabase.__jianghuCloudDatabase;
}
