import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/../auth";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignMembers, campaigns } from "@/lib/cloud-db/schema";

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
    const [owner] = await db
      .select({ role: campaignMembers.role })
      .from(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
      .limit(1);
    if (owner?.role !== "owner") return NextResponse.json({ error: "Only the campaign owner can delete this campaign." }, { status: 403 });
    const deleted = await db.delete(campaigns).where(eq(campaigns.id, id)).returning({ id: campaigns.id });
    if (!deleted.length) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Campaign could not be deleted." }, { status: 503 });
  }
}
