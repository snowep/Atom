import { NextResponse } from "next/server";
import { restore } from "@/jianghu/engine";
import { clearLocalSave, loadLocalSaveRecord, LocalSaveRecoveryError, persistLocalSave } from "@/lib/db/repository";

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
    const payload: unknown = await request.json();
    const save = restore(JSON.stringify(payload));
    if (!save) {
      return NextResponse.json({ error: "The save payload is invalid or unsupported." }, { status: 400 });
    }
    persistLocalSave(save);
    return NextResponse.json({ ok: true, version: save.version });
  } catch {
    return NextResponse.json({ error: "The local database could not store the save." }, { status: 503 });
  }
}

export async function DELETE() {
  try {
    clearLocalSave();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "The local database could not clear the save." }, { status: 503 });
  }
}
