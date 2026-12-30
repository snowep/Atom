import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import {
  beginDatabaseReplacement,
  endDatabaseReplacement,
  getDatabase,
  getDatabasePath,
  resolveBackupDirectory,
  resolveDataDirectory,
} from "@/server/db";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { createDatabaseBackupInWorker, migrateDatabaseInWorker, validateDatabaseInWorker } from "@/server/db/worker";
import { isSameOriginLocalRequest, readRequestBodyWithLimit, RequestBodyTooLargeError } from "@/server/http/request-security";
import { logEvent } from "@/server/logging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SAVE_BYTES = 100 * 1024 * 1024;
const MAX_MULTIPART_OVERHEAD_BYTES = 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_SAVE_BYTES + MAX_MULTIPART_OVERHEAD_BYTES;

async function removeSqliteSidecars(databasePath: string): Promise<void> {
  await Promise.all([
    rm(databasePath + "-wal", { force: true }),
    rm(databasePath + "-shm", { force: true }),
  ]);
}

export async function POST(request: Request) {
  const rateLimitResponse = apiRateLimitResponse("POST /api/save/import");
  if (rateLimitResponse) return rateLimitResponse;
  if (!isSameOriginLocalRequest(request)) {
    return NextResponse.json({ error: "Save import requires a same-origin request from the local Atom application." }, {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }

  let temporaryDirectory: string | null = null;
  let databasePath: string | null = null;
  let previousPath: string | null = null;
  let previousMoved = false;
  let candidateInstalled = false;
  let replacementLocked = false;

  try {
    const boundedRequest = await readRequestBodyWithLimit(request, MAX_REQUEST_BYTES);
    const form = await boundedRequest.formData();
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
    await migrateDatabaseInWorker(candidatePath);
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
    beginDatabaseReplacement();
    replacementLocked = true;

    try {
      await removeSqliteSidecars(databasePath);
      await rename(databasePath, previousPath);
      previousMoved = true;
      await rename(candidatePath, databasePath);
      candidateInstalled = true;

      endDatabaseReplacement();
      replacementLocked = false;
      getDatabase();
    } catch (error) {
      if (!replacementLocked) {
        beginDatabaseReplacement();
        replacementLocked = true;
      }
      if (candidateInstalled) await rm(databasePath, { force: true });
      await removeSqliteSidecars(databasePath);
      if (previousMoved) {
        await rename(previousPath, databasePath);
        previousMoved = false;
      }
      endDatabaseReplacement();
      replacementLocked = false;
      getDatabase();
      throw error;
    }

    if (previousMoved) {
      await rm(previousPath, { force: true });
      previousMoved = false;
    }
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
    if (error instanceof RequestBodyTooLargeError) {
      return NextResponse.json({ error: "Save import request exceeds the 100 MB upload limit." }, {
        status: 413,
        headers: { "Cache-Control": "no-store" },
      });
    }
    logEvent("error", "save.import_failed", { previousMoved, candidateInstalled, preservedOriginalPath: previousMoved ? previousPath : null }, error);
    return NextResponse.json({
      error: "The Atom save could not be imported. The previous save was preserved.",
    }, { status: 400 });
  } finally {
    if (replacementLocked) endDatabaseReplacement();
    if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
  }
}
