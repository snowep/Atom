import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ABILITY_KEYS, SKILL_KEYS } from "@/game/character/types";
import { CharacterCannotActError, CharacterNotFoundError, createD20Test, listD20Tests } from "@/server/game/d20-tests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const D20TestRequestSchema = z.object({
  characterId: z.string().uuid(),
  kind: z.enum(["ability-check", "saving-throw", "attack-roll"]),
  ability: z.enum(ABILITY_KEYS).optional(),
  skill: z.enum(SKILL_KEYS).optional(),
  weaponKey: z.string().trim().min(1).max(60).optional(),
  targetNumber: z.number().int().min(1).max(1_000_000),
  mode: z.enum(["normal", "advantage", "disadvantage"]).default("normal"),
}).strict().superRefine((value, context) => {
  if (value.kind === "saving-throw" && !value.ability) {
    context.addIssue({ code: "custom", path: ["ability"], message: "Saving throws require an ability." });
  }
  if (value.kind === "attack-roll" && (!value.ability || !value.weaponKey)) {
    context.addIssue({ code: "custom", path: ["weaponKey"], message: "Attack rolls require an ability and weapon key." });
  }
  if (value.kind === "ability-check" && !value.ability && !value.skill) {
    context.addIssue({ code: "custom", path: ["skill"], message: "Ability checks require an ability or skill." });
  }
});

export async function GET(request: Request) {
  const characterId = new URL(request.url).searchParams.get("characterId");
  if (!characterId || !z.string().uuid().safeParse(characterId).success) {
    return NextResponse.json({ error: "A valid characterId query parameter is required." }, { status: 400 });
  }
  try {
    return NextResponse.json({ checks: listD20Tests(characterId) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load D20 test history." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  if (process.env.ATOM_ENABLE_DEVELOPER_TOOLS !== "1") {
    return Response.json({ error: "This rules sandbox action is disabled outside developer mode." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/rules/d20-test");
  if (rateLimitResponse) return rateLimitResponse;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = D20TestRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "D20 test request is invalid.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const check = createD20Test(parsed.data);
    return NextResponse.json({ check }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CharacterCannotActError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof CharacterNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof RangeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "D20 test could not be resolved." }, { status: 500 });
  }
}
