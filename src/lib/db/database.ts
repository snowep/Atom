import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { schema } from "./schema";

type LocalDatabase = {
  sqlite: Database.Database;
  orm: BetterSQLite3Database<typeof schema>;
};

type MigrationJournal = { entries: Array<{ idx: number }> };

const globalDatabase = globalThis as typeof globalThis & {
  __jianghuLocalDatabase?: LocalDatabase;
};

function countAppliedMigrations(sqlite: Database.Database): number {
  try {
    const result = sqlite
      .prepare("SELECT COUNT(*) AS count FROM __drizzle_migrations")
      .get() as { count: number };
    return result.count;
  } catch {
    return 0;
  }
}

function backupBeforeMigration(
  sqlite: Database.Database,
  filePath: string,
  applied: number,
  target: number,
): void {
  if (!existsSync(filePath) || statSync(filePath).size === 0 || applied >= target) return;
  sqlite.pragma("wal_checkpoint(FULL)");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  copyFileSync(filePath, `${filePath}.${timestamp}.bak`);
}

export function createLocalDatabase(
  filePath = resolve(process.env.JIANGHU_DB_PATH || join(process.cwd(), "data", "jianghu.db")),
  migrationsFolder = join(process.cwd(), "drizzle"),
): LocalDatabase {
  mkdirSync(dirname(filePath), { recursive: true });
  const sqlite = new Database(filePath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");

  const journal = JSON.parse(
    readFileSync(join(migrationsFolder, "meta", "_journal.json"), "utf8"),
  ) as MigrationJournal;
  const targetVersion = journal.entries.length;
  backupBeforeMigration(sqlite, filePath, countAppliedMigrations(sqlite), targetVersion);

  const orm = drizzle(sqlite, { schema });
  migrate(orm, { migrationsFolder });
  sqlite.pragma(`user_version = ${targetVersion}`);

  return { sqlite, orm };
}

export function getLocalDatabase(): LocalDatabase {
  if (!globalDatabase.__jianghuLocalDatabase) {
    globalDatabase.__jianghuLocalDatabase = createLocalDatabase();
  }
  return globalDatabase.__jianghuLocalDatabase;
}
