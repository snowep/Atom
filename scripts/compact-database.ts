import { closeDatabase, getDatabase, getDatabasePath } from "../src/server/db";
import { compactDatabaseInWorker } from "../src/server/db/worker";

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
