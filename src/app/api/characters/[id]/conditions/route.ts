import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CHARACTER_CONDITION_IDS } from "@/game/rules/conditions";
import {
  advanceCharacterConditions,
  applyCharacterCondition,
  listCharacterConditions,
  removeCharacterCondition,
} from "@/server/game/conditions";
import { loadCharacter } from "@/server/game/characters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };
const IdSchema = z.string().uuid();
const ApplySchema = z.object({
  condition: z.enum(CHARACTER_CONDITION_IDS),
  sourceActorId: z.string().uuid().optional(),
  remainingTurns: z.number().int().min(1).max(1000).nullable().optional(),
}).strict();
const AdvanceSchema = z.object({ action: z.literal("advance-turn") }).strict();

async function getCharacterId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  return IdSchema.safeParse(id).success ? id : null;
}

export async function GET(_request: Request, context: RouteContext) {
  const characterId = await getCharacterId(context);
  if (!characterId) return NextResponse.json({ error: "A valid character ID is required." }, { status: 400 });
  if (!loadCharacter(characterId)) return NextResponse.json({ error: "Character was not found." }, { status: 404 });
  return NextResponse.json(
    { conditions: listCharacterConditions(characterId) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  if (process.env.ATOM_ENABLE_DEVELOPER_TOOLS !== "1") {
    return Response.json({ error: "This rules sandbox action is disabled outside developer mode." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/characters/[id]/conditions");
  if (rateLimitResponse) return rateLimitResponse;
  const characterId = await getCharacterId(context);
  if (!characterId) return NextResponse.json({ error: "A valid character ID is required." }, { status: 400 });
  if (!loadCharacter(characterId)) return NextResponse.json({ error: "Character was not found." }, { status: 404 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }

  const parsed = ApplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Condition request is invalid.", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const condition = applyCharacterCondition({ characterId, ...parsed.data });
    return NextResponse.json({ condition }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof RangeError) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Unable to apply condition." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  if (process.env.ATOM_ENABLE_DEVELOPER_TOOLS !== "1") {
    return Response.json({ error: "This rules sandbox action is disabled outside developer mode." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("DELETE /api/characters/[id]/conditions");
  if (rateLimitResponse) return rateLimitResponse;
  const characterId = await getCharacterId(context);
  if (!characterId) return NextResponse.json({ error: "A valid character ID is required." }, { status: 400 });
  if (!loadCharacter(characterId)) return NextResponse.json({ error: "Character was not found." }, { status: 404 });

  const conditionId = new URL(request.url).searchParams.get("conditionId");
  if (!conditionId || !IdSchema.safeParse(conditionId).success) {
    return NextResponse.json({ error: "A valid conditionId query parameter is required." }, { status: 400 });
  }
  const removed = removeCharacterCondition(characterId, conditionId);
  return removed
    ? NextResponse.json({ removed: true })
    : NextResponse.json({ error: "Condition was not found." }, { status: 404 });
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  if (process.env.ATOM_ENABLE_DEVELOPER_TOOLS !== "1") {
    return Response.json({ error: "This rules sandbox action is disabled outside developer mode." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("PATCH /api/characters/[id]/conditions");
  if (rateLimitResponse) return rateLimitResponse;
  const characterId = await getCharacterId(context);
  if (!characterId) return NextResponse.json({ error: "A valid character ID is required." }, { status: 400 });
  if (!loadCharacter(characterId)) return NextResponse.json({ error: "Character was not found." }, { status: 404 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const parsed = AdvanceSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Unsupported turn action." }, { status: 400 });

  return NextResponse.json(
    { conditions: advanceCharacterConditions(characterId) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
