import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/../auth";
import { restore } from "@/jianghu/engine";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignMembers, cloudCharacters } from "@/lib/cloud-db/schema";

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

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud account storage is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const { db } = getCloudDatabase();
    const [row] = await db
      .select()
      .from(cloudCharacters)
      .where(and(eq(cloudCharacters.id, id), eq(cloudCharacters.userId, session.user.id)))
      .limit(1);
    if (!row) return NextResponse.json({ error: "Character not found." }, { status: 404 });
    if (checksum(row.payload) !== row.checksum) {
      return NextResponse.json({ error: "Cloud save integrity check failed." }, { status: 500 });
    }
    const save = restore(JSON.stringify(row.payload));
    if (!save) return NextResponse.json({ error: "Cloud save version is unsupported." }, { status: 422 });
    return NextResponse.json({ id: row.id, revision: row.revision, save });
  } catch {
    return NextResponse.json({ error: "Cloud character could not be loaded." }, { status: 503 });
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud account storage is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json() as { save?: unknown; expectedRevision?: number };
    if (typeof body.expectedRevision !== "number" || !Number.isInteger(body.expectedRevision) || body.expectedRevision < 1) {
      return NextResponse.json({ error: "A valid expectedRevision is required." }, { status: 400 });
    }
    const expectedRevision: number = body.expectedRevision;
    const save = restore(JSON.stringify(body.save ?? null));
    if (!save) return NextResponse.json({ error: "Invalid character save." }, { status: 400 });
    const payload = JSON.parse(stableStringify(save));
    const { db } = getCloudDatabase();
    const [updated] = await db
      .update(cloudCharacters)
      .set({
        name: save.name,
        gameVersion: save.version,
        payload,
        checksum: checksum(payload),
        revision: sql`${cloudCharacters.revision} + 1`,
        updatedAt: new Date(),
      })
      .where(and(
        eq(cloudCharacters.id, id),
        eq(cloudCharacters.userId, session.user.id),
        eq(cloudCharacters.revision, expectedRevision),
      ))
      .returning({ id: cloudCharacters.id, revision: cloudCharacters.revision });
    if (updated) return NextResponse.json(updated);
    const [owned] = await db
      .select({ revision: cloudCharacters.revision })
      .from(cloudCharacters)
      .where(and(eq(cloudCharacters.id, id), eq(cloudCharacters.userId, session.user.id)))
      .limit(1);
    if (!owned) return NextResponse.json({ error: "Character not found." }, { status: 404 });
    return NextResponse.json({ error: "Save conflict. Reload the latest cloud revision.", revision: owned.revision }, { status: 409 });
  } catch {
    return NextResponse.json({ error: "Cloud character could not be updated." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud account storage is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const { db } = getCloudDatabase();
    const [membership] = await db
      .select({ campaignId: campaignMembers.campaignId })
      .from(campaignMembers)
      .where(eq(campaignMembers.characterId, id))
      .limit(1);
    if (membership) return NextResponse.json({ error: "This character belongs to an active campaign. Leave or delete the campaign first." }, { status: 409 });
    const deleted = await db
      .delete(cloudCharacters)
      .where(and(eq(cloudCharacters.id, id), eq(cloudCharacters.userId, session.user.id)))
      .returning({ id: cloudCharacters.id });
    if (deleted.length === 0) return NextResponse.json({ error: "Character not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Cloud character could not be deleted." }, { status: 503 });
  }
}
