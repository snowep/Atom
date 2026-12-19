import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignMembers } from "@/lib/cloud-db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const { db } = getCloudDatabase();
    const updated = await db
      .update(campaignMembers)
      .set({ lastSeenAt: new Date() })
      .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
      .returning({ userId: campaignMembers.userId, lastSeenAt: campaignMembers.lastSeenAt });
    if (updated.length === 0) return NextResponse.json({ error: "Campaign membership required." }, { status: 403 });
    return NextResponse.json({ ok: true, lastSeenAt: updated[0].lastSeenAt });
  } catch {
    return NextResponse.json({ error: "Presence update failed." }, { status: 503 });
  }
}
