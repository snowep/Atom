import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@/../auth";
import { restore } from "@/jianghu/engine";
import { getCloudDatabase } from "@/lib/cloud-db";
import { cloudCharacters, campaignMembers, campaigns } from "@/lib/cloud-db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(object[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function checksum(value: unknown): string {
  return createHash("sha256").update(stableStringify(value)).digest("hex");
}

export async function GET() {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { db } = getCloudDatabase();
    const rows = await db
      .select({
        id: campaigns.id,
        name: campaigns.name,
        scene: campaigns.scene,
        stateVersion: campaigns.stateVersion,
        role: campaignMembers.role,
        currentTurnUserId: campaigns.currentTurnUserId,
        updatedAt: campaigns.updatedAt,
      })
      .from(campaignMembers)
      .innerJoin(campaigns, eq(campaignMembers.campaignId, campaigns.id))
      .where(eq(campaignMembers.userId, session.user.id))
      .orderBy(desc(campaigns.updatedAt));
    return NextResponse.json({ campaigns: rows });
  } catch {
    return NextResponse.json({ error: "Campaign list is unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const body = await request.json() as { name?: string; characterId?: string };
    const name = body.name?.trim();
    if (!name || name.length > 48 || !body.characterId) {
      return NextResponse.json({ error: "A campaign name (1–48 characters) and cloud character are required." }, { status: 400 });
    }
    const { db } = getCloudDatabase();
    const [character] = await db
      .select()
      .from(cloudCharacters)
      .where(and(eq(cloudCharacters.id, body.characterId), eq(cloudCharacters.userId, session.user.id)))
      .limit(1);
    if (!character) return NextResponse.json({ error: "Cloud character not found." }, { status: 404 });
    if (checksum(character.payload) !== character.checksum) {
      return NextResponse.json({ error: "Cloud character integrity check failed." }, { status: 500 });
    }
    const save = restore(JSON.stringify(character.payload));
    if (!save) return NextResponse.json({ error: "Cloud character save is unsupported." }, { status: 422 });

    const id = randomUUID();
    await db.transaction(async (tx) => {
      await tx.insert(campaigns).values({
        id,
        ownerId: session.user.id,
        name,
        scene: save.place,
        stateVersion: 1,
        state: save,
        currentTurnUserId: session.user.id,
      });
      await tx.insert(campaignMembers).values({
        campaignId: id,
        userId: session.user.id,
        characterId: character.id,
        role: "owner",
        turnOrder: 0,
        lastSeenAt: new Date(),
      });
    });
    return NextResponse.json({ id, name, scene: save.place, stateVersion: 1 }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Campaign could not be created." }, { status: 503 });
  }
}
