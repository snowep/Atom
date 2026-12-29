import { closeDatabase, getDatabase, getDatabasePath } from "../src/server/db";
import { compactDatabaseInWorker } from "../src/server/db/worker";

async function main(): Promise<void> {
  try {
    getDatabase();
    const databasePath = getDatabasePath();
    closeDatabase();
    const result = await compactDatabaseInWorker(databasePath);
    process.stdout.write(
      "SQLite maintenance complete: " + result.beforeBytes + " -> " + result.afterBytes +
      " bytes; " + result.tables + " tables; integrity verified.\n",
    );
  } finally {
    closeDatabase();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
