import { closeDatabase, getDatabase, getDatabasePath } from "../src/server/db";
import { validateDatabaseInWorker } from "../src/server/db/worker";

try {
  getDatabase();
  const databasePath = getDatabasePath();
  closeDatabase();
  const result = await validateDatabaseInWorker(databasePath);
  if (!result.valid) throw new Error("SQLite verification query failed.");
  process.stdout.write(
    "SQLite is ready: " + databasePath + " (" + result.tables + " tables, " +
    result.sizeInBytes + " bytes; worker integrity checks passed)\n",
  );
} finally {
  closeDatabase();
}
