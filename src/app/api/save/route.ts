import { NextResponse } from "next/server";
import { restore } from "@/jianghu/engine";
import { clearLocalSave, loadLocalSaveRecord, LocalSaveConflictError, LocalSaveRecoveryError, persistLocalSave } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const record = loadLocalSaveRecord();
    return NextResponse.json({ save: record?.save ?? null, updatedAt: record?.updatedAt ?? 0, recoveredFromBackup: record?.recoveredFromBackup ?? false, recovery: record?.recovery ?? null });
  } catch (error) {
    console.error("[ATOM save] Failed to load local save:", error);
    if (error instanceof LocalSaveRecoveryError) {
      return NextResponse.json({ error: error.message, rawSnapshots: error.rawSnapshots }, { status: 409 });
    }
    return NextResponse.json({ error: "The local database could not read the save." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  try {
    const expectedHeader = request.headers.get("if-match");
    if (expectedHeader === null) {
      return NextResponse.json({ error: "If-Match is required for save writes." }, { status: 428 });
    }
    const normalizedHeader = expectedHeader.replace(/^"|"$/g, "");
    if (!/^\d+$/.test(normalizedHeader)) {
      return NextResponse.json({ error: "If-Match must contain a non-negative save timestamp." }, { status: 400 });
    }
    const expectedUpdatedAt = Number(normalizedHeader);
    if (!Number.isSafeInteger(expectedUpdatedAt)) {
      return NextResponse.json({ error: "If-Match must contain a safe save timestamp." }, { status: 400 });
    }

    const payload: unknown = await request.json();
    const save = restore(JSON.stringify(payload));
    if (!save) {
      return NextResponse.json({ error: "The save payload is invalid or unsupported." }, { status: 400 });
    }
    const updatedAt = persistLocalSave(save, expectedUpdatedAt);
    return NextResponse.json({ ok: true, version: save.version, updatedAt }, {
      headers: { ETag: `"${updatedAt}"` },
    });
  } catch (error) {
    if (error instanceof LocalSaveConflictError) {
      return NextResponse.json({
        error: error.message,
        expectedUpdatedAt: error.expectedUpdatedAt,
        actualUpdatedAt: error.actualUpdatedAt,
      }, { status: 409 });
    }
    return NextResponse.json({ error: "The local database could not store the save." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const expectedHeader = request.headers.get("if-match");
  if (expectedHeader === null) {
    return NextResponse.json({ error: "If-Match is required to clear a save." }, { status: 428 });
  }
  const normalizedHeader = expectedHeader.replace(/^"|"$/g, "");
  if (!/^\d+$/.test(normalizedHeader)) {
    return NextResponse.json({ error: "If-Match must contain a non-negative save timestamp." }, { status: 400 });
  }
  const expectedUpdatedAt = Number(normalizedHeader);
  if (!Number.isSafeInteger(expectedUpdatedAt)) {
    return NextResponse.json({ error: "If-Match must contain a safe save timestamp." }, { status: 400 });
  }
  try {
    clearLocalSave(expectedUpdatedAt);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof LocalSaveConflictError) {
      return NextResponse.json({
        error: error.message,
        expectedUpdatedAt: error.expectedUpdatedAt,
        actualUpdatedAt: error.actualUpdatedAt,
      }, { status: 409 });
    }
    return NextResponse.json({ error: "The local database could not clear the save." }, { status: 503 });
  }
}
