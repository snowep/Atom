import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignInvites, campaignMembers, campaigns } from "@/lib/cloud-db/schema";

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
    const result = await db.transaction(async (tx) => {
      // Lock campaign existence against concurrent deletion before authorizing invite creation.
      const [campaign] = await tx.select({ id: campaigns.id }).from(campaigns).where(eq(campaigns.id, id)).for("update").limit(1);
      if (!campaign) return { ok: false as const, status: 404 as const };
      const [membership] = await tx
        .select({ role: campaignMembers.role })
        .from(campaignMembers)
        .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
        .limit(1);
      if (membership?.role !== "owner") return { ok: false as const, status: 403 as const };
      const code = randomBytes(9).toString("base64url");
      const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
      await tx.insert(campaignInvites).values({
        code,
        campaignId: id,
        createdBy: session.user.id,
        role,
        usesRemaining,
        expiresAt,
      });
      return { ok: true as const, code, role, usesRemaining, expiresAt };
    });
    if (!result.ok) {
      return NextResponse.json(
        { error: result.status === 404 ? "Campaign not found." : "Only the campaign owner can create invitations." },
        { status: result.status },
      );
    }
    return NextResponse.json({ code: result.code, role: result.role, usesRemaining: result.usesRemaining, expiresAt: result.expiresAt }, { status: 201 });
  } catch (error) {
    console.error("[campaigns/invite] Failed to create invitation:", error);
    return NextResponse.json({ error: "Campaign invitation could not be created." }, { status: 503 });
  }
}
