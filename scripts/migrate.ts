import { closeDatabase, getDatabase } from "../src/server/db";

try {
  getDatabase();
  process.stdout.write("Atom database migrations are up to date.\n");
} finally {
  closeDatabase();
}
