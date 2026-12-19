import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignMembers, campaigns } from "@/lib/cloud-db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json() as { userId?: string };
    if (!body.userId) return NextResponse.json({ error: "A target party member is required." }, { status: 400 });
    const { db } = getCloudDatabase();
    const [owner] = await db
      .select({ role: campaignMembers.role })
      .from(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
      .limit(1);
    if (owner?.role !== "owner") return NextResponse.json({ error: "Only the campaign owner can assign turns." }, { status: 403 });
    const [target] = await db
      .select({ role: campaignMembers.role })
      .from(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, body.userId)))
      .limit(1);
    if (!target || target.role === "spectator") return NextResponse.json({ error: "Turn owner must be an active party member." }, { status: 404 });
    const [updated] = await db
      .update(campaigns)
      .set({ currentTurnUserId: body.userId, stateVersion: sql`${campaigns.stateVersion} + 1`, updatedAt: new Date() })
      .where(eq(campaigns.id, id))
      .returning({ stateVersion: campaigns.stateVersion });
    if (!updated) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    return NextResponse.json({ currentTurnUserId: body.userId, stateVersion: updated.stateVersion });
  } catch {
    return NextResponse.json({ error: "Turn ownership could not be changed." }, { status: 503 });
  }
}
