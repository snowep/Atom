import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { NextResponse } from "next/server";
import { z } from "zod";
import { EncounterError, getLatestEncounter, startEncounter } from "@/server/game/encounters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const StartSchema = z.object({ characterId: z.string().uuid() }).strict();

export async function GET(request: Request) {
  const characterId = new URL(request.url).searchParams.get("characterId");
  if (!characterId || !z.string().uuid().safeParse(characterId).success) {
    return NextResponse.json({ error: "A valid characterId query parameter is required." }, { status: 400 });
  }
  try {
    return NextResponse.json({ encounter: getLatestEncounter(characterId) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Encounter state could not be loaded." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const parsed = StartSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Encounter start request is invalid." }, { status: 400 });
  try {
    return NextResponse.json({ encounter: startEncounter(parsed.data.characterId) }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof EncounterError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Encounter could not be started." }, { status: 500 });
  }
}
