import { getDatabasePath } from "./index";
import { archiveWorldEventsInWorker } from "./worker";

export async function archiveOldWorldEvents(retentionHours = 24 * 30) {
  return archiveWorldEventsInWorker(getDatabasePath(), retentionHours);
}
