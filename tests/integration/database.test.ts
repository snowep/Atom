import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appMetadata } from "../../src/server/db/schema";
import { closeDatabase, getDatabase, getDatabasePath } from "../../src/server/db";

let dataDirectory = "";

beforeAll(() => {
  dataDirectory = mkdtempSync(join(tmpdir(), "atom-db-test-"));
  process.env.ATOM_DATA_DIR = dataDirectory;
});

afterAll(() => {
  closeDatabase();
  delete process.env.ATOM_DATA_DIR;
  rmSync(dataDirectory, { recursive: true, force: true });
});

describe("local SQLite persistence", () => {
  it("creates the database and applies the initial migration", () => {
    const db = getDatabase();
    expect(db.select().from(appMetadata).all()).toEqual([]);
    expect(getDatabasePath()).toContain("atom.db");
  });

  it("persists metadata through Drizzle", () => {
    const db = getDatabase();
    db.insert(appMetadata).values({
      key: "m0-test",
      value: "persisted",
      updatedAt: new Date(),
    }).run();

    const row = db.select().from(appMetadata)
      .where(eq(appMetadata.key, "m0-test"))
      .get();

    expect(row?.value).toBe("persisted");
  });
});
