import { NextResponse } from "next/server";
import { loadD20Test } from "@/server/game/d20-tests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const check = loadD20Test(id);
  if (!check) return NextResponse.json({ error: "D20 test was not found." }, { status: 404 });
  return NextResponse.json({ check }, { headers: { "Cache-Control": "no-store" } });
}
