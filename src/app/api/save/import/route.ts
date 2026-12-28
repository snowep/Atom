import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { closeDatabase, getDatabase, getDatabasePath, resolveBackupDirectory, resolveDataDirectory } from "@/server/db";
import { createDatabaseBackupInWorker, validateDatabaseInWorker } from "@/server/db/worker";
import { logEvent } from "@/server/logging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SAVE_BYTES = 100 * 1024 * 1024;

async function removeSqliteSidecars(databasePath: string): Promise<void> {
  await Promise.all([
    rm(databasePath + "-wal", { force: true }),
    rm(databasePath + "-shm", { force: true }),
  ]);
}

export async function POST(request: Request) {
  const rateLimitResponse = apiRateLimitResponse("POST /api/save/import");
  if (rateLimitResponse) return rateLimitResponse;

  let temporaryDirectory: string | null = null;
  let databasePath: string | null = null;
  let previousPath: string | null = null;
  let swapped = false;

  try {
    const form = await request.formData();
    const uploaded = form.get("save");
    if (!(uploaded instanceof File)) {
      return NextResponse.json({ error: "Select an Atom save file to import." }, { status: 400 });
    }
    if (uploaded.size < 1 || uploaded.size > MAX_SAVE_BYTES) {
      return NextResponse.json({ error: "Save files must be between 1 byte and 100 MB." }, { status: 413 });
    }

    await mkdir(resolveDataDirectory(), { recursive: true });
    temporaryDirectory = await mkdtemp(join(resolveDataDirectory(), ".atom-import-"));
    const candidatePath = join(temporaryDirectory, "candidate.sqlite");
    await writeFile(candidatePath, new Uint8Array(await uploaded.arrayBuffer()));
    const validation = await validateDatabaseInWorker(candidatePath);

    getDatabase();
    databasePath = getDatabasePath();
    await mkdir(resolveBackupDirectory(), { recursive: true });
    const backupPath = join(
      resolveBackupDirectory(),
      "atom-pre-import-" + new Date().toISOString().replace(/[:.]/g, "-") + "-" + randomUUID().slice(0, 8) + ".sqlite",
    );
    await createDatabaseBackupInWorker(databasePath, backupPath);

    previousPath = databasePath + ".pre-import-" + randomUUID();
    closeDatabase();
    await removeSqliteSidecars(databasePath);
    await rename(databasePath, previousPath);
    await rename(candidatePath, databasePath);
    swapped = true;

    try {
      getDatabase();
    } catch (error) {
      closeDatabase();
      await rm(databasePath, { force: true });
      await removeSqliteSidecars(databasePath);
      await rename(previousPath, databasePath);
      swapped = false;
      getDatabase();
      throw error;
    }

    await rm(previousPath, { force: true });
    previousPath = null;
    logEvent("info", "save.import_completed", {
      sizeInBytes: uploaded.size,
      tables: validation.tables,
      backupPath,
    });
    return NextResponse.json({
      imported: true,
      sizeInBytes: uploaded.size,
      tables: validation.tables,
      backupCreated: true,
    }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    logEvent("error", "save.import_failed", { swapped }, error);
    return NextResponse.json({ error: "The Atom save could not be imported. The previous save was preserved." }, { status: 400 });
  } finally {
    if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
    if (previousPath && databasePath) {
      if (!swapped) await rm(previousPath, { force: true });
    }
    closeDatabase();
  }
}
