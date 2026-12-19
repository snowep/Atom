import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignInvites, campaignMembers } from "@/lib/cloud-db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({})) as { role?: string; usesRemaining?: number; expiresInHours?: number };
    const role = body.role === "spectator" ? "spectator" : "player";
    const usesRemaining = Number.isInteger(body.usesRemaining) ? Math.max(1, Math.min(10, body.usesRemaining ?? 4)) : 4;
    const expiresInHours = Number.isInteger(body.expiresInHours) ? Math.max(1, Math.min(168, body.expiresInHours ?? 168)) : 168;
    const { db } = getCloudDatabase();
    const [membership] = await db
      .select({ role: campaignMembers.role })
      .from(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
      .limit(1);
    if (membership?.role !== "owner") return NextResponse.json({ error: "Only the campaign owner can create invitations." }, { status: 403 });
    const code = randomBytes(9).toString("base64url");
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
    await db.insert(campaignInvites).values({
      code,
      campaignId: id,
      createdBy: session.user.id,
      role,
      usesRemaining,
      expiresAt,
    });
    return NextResponse.json({ code, role, usesRemaining, expiresAt }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Campaign invitation could not be created." }, { status: 503 });
  }
}
