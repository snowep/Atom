import { isSameOriginLocalRequest } from "@/server/http/request-security";
import { apiRateLimitResponse } from "@/server/http/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { WEAPON_IDS } from "@/game/rules/combat/weapons";
import { WeaponAttackCannotActError, WeaponAttackCharacterNotFoundError, WeaponAttackEquipmentConflictError, WeaponAttackWeaponNotEquippedError, listWeaponAttacks, performWeaponAttack } from "@/server/game/weapon-attacks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WeaponAttackRequestSchema = z.object({
  characterId: z.string().uuid(),
  weaponId: z.enum(WEAPON_IDS),
  targetDefense: z.number().int().min(1).max(1_000_000),
  targetDistance: z.number().int().min(0).max(100_000).default(5),
  grip: z.enum(["one-handed", "two-handed"]).optional(),
  mode: z.enum(["normal", "advantage", "disadvantage"]).default("normal"),
}).strict();

export async function GET(request: Request) {
  const characterId = new URL(request.url).searchParams.get("characterId");
  if (!characterId || !z.string().uuid().safeParse(characterId).success) {
    return NextResponse.json({ error: "A valid characterId query parameter is required." }, { status: 400 });
  }
  try {
    return NextResponse.json(
      { attacks: listWeaponAttacks(characterId) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to load combat history." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  if (process.env.ATOM_ENABLE_DEVELOPER_TOOLS !== "1") {
    return Response.json({ error: "This rules sandbox action is disabled outside developer mode." }, { status: 403 });
  }
  if (!isSameOriginLocalRequest(request)) {
    return Response.json({ error: "This mutation requires a same-origin local request." }, { status: 403 });
  }
  const rateLimitResponse = apiRateLimitResponse("POST /api/combat/weapon-attack");
  if (rateLimitResponse) return rateLimitResponse;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = WeaponAttackRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Weapon attack request is invalid.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const attack = performWeaponAttack(parsed.data);
    return NextResponse.json(
      { attack },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof WeaponAttackCannotActError || error instanceof WeaponAttackWeaponNotEquippedError || error instanceof WeaponAttackEquipmentConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof WeaponAttackCharacterNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof RangeError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Weapon attack could not be resolved." }, { status: 500 });
  }
}
