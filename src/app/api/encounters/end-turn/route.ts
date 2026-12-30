import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { EncounterError, attackEncounter, endEncounterTurn } from "@/server/game/encounters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ActionSchema = z.object({
  characterId: z.string().uuid(),
  actionId: z.string().uuid(),
}).strict();

function parseRequest(body: unknown) {
  const parsed = ActionSchema.safeParse(body);
  return parsed.success ? parsed.data : null;
}

async function handle(request: Request, action: "attack" | "end-turn") {
  if (!isSameOriginLocalRequest(request)) {
    return NextResponse.json({ error: "Encounter actions require a same-origin local request." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/encounters/end-turn");
  if (rateLimitResponse) return rateLimitResponse;
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const parsed = parseRequest(body);
  if (!parsed) return NextResponse.json({ error: "Encounter action request is invalid." }, { status: 400 });
  try {
    const encounter = action === "attack"
      ? attackEncounter(parsed.characterId, parsed.actionId)
      : endEncounterTurn(parsed.characterId, parsed.actionId);
    return NextResponse.json({ encounter }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof EncounterError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof RangeError) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Encounter action could not be resolved." }, { status: 500 });
  }
}

export async function POST(request: Request) { return handle(request, "end-turn"); }
