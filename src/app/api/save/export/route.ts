import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { getDatabase, getDatabasePath } from "@/server/db";
import { createDatabaseBackupInWorker } from "@/server/db/worker";
import { logEvent } from "@/server/logging";
import { isSameOriginLocalRequest } from "@/server/http/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return NextResponse.json({ error: "Save export requires a same-origin local request." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const rateLimitResponse = apiRateLimitResponse("GET /api/save/export");
  if (rateLimitResponse) return rateLimitResponse;

  let temporaryDirectory: string | null = null;
  try {
    getDatabase();
    temporaryDirectory = await mkdtemp(join(tmpdir(), "atom-save-export-"));
    const filePath = join(temporaryDirectory, "atom-save.sqlite");
    await createDatabaseBackupInWorker(getDatabasePath(), filePath);
    const file = await readFile(filePath);
    logEvent("info", "save.export_completed", { sizeInBytes: file.byteLength });
    return new NextResponse(new Uint8Array(file), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.sqlite3",
        "Content-Disposition": 'attachment; filename="atom-save.sqlite"',
        "Content-Length": String(file.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    logEvent("error", "save.export_failed", {}, error);
    return NextResponse.json({ error: "The Atom save could not be exported." }, { status: 500 });
  } finally {
    if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
  }
}
