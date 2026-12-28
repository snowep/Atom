import { closeDatabase, getDatabase, getDatabasePath } from "../src/server/db";
import { archiveWorldEventsInWorker } from "../src/server/db/worker";

const retentionHours = process.argv[2] === undefined ? 24 * 30 : Number(process.argv[2]);
if (!Number.isSafeInteger(retentionHours) || retentionHours < 24 || retentionHours > 24 * 3650) {
  throw new RangeError("Usage: pnpm db:archive [retention-hours], between 24 and 87,600.");
}

try {
  getDatabase();
  const databasePath = getDatabasePath();
  closeDatabase();
  const result = await archiveWorldEventsInWorker(databasePath, retentionHours);
  process.stdout.write(
    "Archived " + result.archived + " world event(s) older than world clock hour " +
    result.cutoffClockHour + ".\n",
  );
} finally {
  closeDatabase();
}
