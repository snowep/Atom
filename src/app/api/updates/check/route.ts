import { NextResponse } from "next/server";
import { checkForUpdates } from "@/server/updates/check";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const result = await checkForUpdates();
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
