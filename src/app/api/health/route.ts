import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { buildInfo } from "@/lib/build-info";
import { getDatabase } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = getDatabase().get(sql`SELECT 1 AS ok`) as { ok: number } | undefined;
    if (result?.ok !== 1) throw new Error("SQLite health query failed.");

    return NextResponse.json(
      {
        status: "ok",
        database: "ok",
        version: buildInfo.version,
        branch: buildInfo.branch,
        commit: buildInfo.commit,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { status: "error", database: "error" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
