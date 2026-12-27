import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

type AtomDatabase = {
  client: InstanceType<typeof Database>;
  db: BetterSQLite3Database<typeof schema>;
  filePath: string;
};

type AtomGlobal = typeof globalThis & { __atomDatabase?: AtomDatabase };
const atomGlobal = globalThis as AtomGlobal;

export function resolveDataDirectory(): string {
  if (process.env.ATOM_DATA_DIR) return process.env.ATOM_DATA_DIR;
  if (process.env.LOCALAPPDATA) return join(process.env.LOCALAPPDATA, "Atom", "data");
  return join(homedir(), ".local", "share", "atom", "data");
}

export function getDatabasePath(): string {
  return join(resolveDataDirectory(), "atom.db");
}

export function getDatabase(): BetterSQLite3Database<typeof schema> {
  if (atomGlobal.__atomDatabase) return atomGlobal.__atomDatabase.db;

  const dataDirectory = resolveDataDirectory();
  mkdirSync(dataDirectory, { recursive: true });

  const filePath = join(dataDirectory, "atom.db");
  const client = new Database(filePath);
  client.pragma("journal_mode = WAL");
  client.pragma("foreign_keys = ON");
  client.pragma("busy_timeout = 5000");

  const db = drizzle(client, { schema });
  const migrationsFolder =
    process.env.ATOM_MIGRATIONS_DIR ?? join(process.cwd(), "drizzle");

  migrate(db, { migrationsFolder });
  atomGlobal.__atomDatabase = { client, db, filePath };
  return db;
}

export function closeDatabase(): void {
  const connection = atomGlobal.__atomDatabase;
  if (!connection) return;
  connection.client.close();
  delete atomGlobal.__atomDatabase;
}
