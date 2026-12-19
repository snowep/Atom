import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { cloudSchema } from "../src/lib/cloud-db/schema";

async function main() {
  const connectionString = process.env.AUTH_DRIZZLE_URL;
  if (!connectionString) throw new Error("AUTH_DRIZZLE_URL is required to migrate the cloud database.");

  const client = postgres(connectionString, { max: 1, prepare: false });
  try {
    const db = drizzle(client, { schema: cloudSchema });
    await migrate(db, { migrationsFolder: "./drizzle-cloud" });
    process.stdout.write("Cloud account database migrations are up to date.\n");
  } finally {
    await client.end();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
  process.exitCode = 1;
});
