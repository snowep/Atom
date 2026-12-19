import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { auth } from "@/../auth";
import { restore } from "@/jianghu/engine";
import type { Save } from "@/jianghu/engine";
import { getCloudDatabase } from "@/lib/cloud-db";
import { campaignActions, campaignMembers, campaigns, cloudCharacters } from "@/lib/cloud-db/schema";
import { mergeCampaignSave, nextTurnUserId, parseCampaignAction, pickCampaignWorld, runCampaignAction } from "@/lib/campaigns/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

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

export async function GET(_request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { id } = await params;
    const { db } = getCloudDatabase();
    const [membership] = await db
      .select({ userId: campaignMembers.userId })
      .from(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
      .limit(1);
    if (!membership) return NextResponse.json({ error: "Campaign membership required." }, { status: 403 });
    const actions = await db
      .select({
        id: campaignActions.id,
        actorUserId: campaignActions.actorUserId,
        baseVersion: campaignActions.baseVersion,
        resultVersion: campaignActions.resultVersion,
        action: campaignActions.action,
        message: campaignActions.message,
        createdAt: campaignActions.createdAt,
      })
      .from(campaignActions)
      .where(eq(campaignActions.campaignId, id))
      .orderBy(desc(campaignActions.createdAt))
      .limit(40);
    return NextResponse.json({ actions: actions.reverse() });
  } catch {
    return NextResponse.json({ error: "Campaign history is unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud service is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: { baseVersion?: number; action?: unknown };
  try {
    body = await request.json() as { baseVersion?: number; action?: unknown };
  } catch {
    return NextResponse.json({ error: "A valid JSON action is required." }, { status: 400 });
  }
  if (typeof body.baseVersion !== "number" || !Number.isInteger(body.baseVersion) || body.baseVersion < 1) {
    return NextResponse.json({ error: "A valid baseVersion is required." }, { status: 400 });
  }
  const campaignAction = parseCampaignAction(body.action);
  if (!campaignAction) return NextResponse.json({ error: "Unsupported or invalid campaign action." }, { status: 400 });

  try {
    const { id } = await params;
    const { db } = getCloudDatabase();
    const result = await db.transaction(async (tx) => {
      const [campaign] = await tx.select().from(campaigns).where(eq(campaigns.id, id)).for("update").limit(1);
      if (!campaign) return { ok: false as const, status: 404, error: "Campaign not found." };
      const [membership] = await tx
        .select()
        .from(campaignMembers)
        .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)))
        .limit(1);
      if (!membership) return { ok: false as const, status: 403, error: "Campaign membership required." };
      if (membership.role === "spectator") return { ok: false as const, status: 403, error: "Spectators cannot submit actions." };
      if (campaign.currentTurnUserId !== session.user.id) {
        return { ok: false as const, status: 409, error: "It is not your turn.", currentVersion: campaign.stateVersion, currentTurnUserId: campaign.currentTurnUserId };
      }
      if (campaign.stateVersion !== body.baseVersion) {
        return { ok: false as const, status: 409, error: "Campaign state changed. Reload before acting.", currentVersion: campaign.stateVersion, currentTurnUserId: campaign.currentTurnUserId };
      }

      const [character] = await tx
        .select()
        .from(cloudCharacters)
        .where(and(eq(cloudCharacters.id, membership.characterId), eq(cloudCharacters.userId, session.user.id)))
        .limit(1);
      if (!character) return { ok: false as const, status: 404, error: "Party character not found." };
      if (checksum(character.payload) !== character.checksum) {
        return { ok: false as const, status: 500, error: "Cloud character integrity check failed." };
      }
      const characterSave = restore(JSON.stringify(character.payload));
      if (!characterSave) return { ok: false as const, status: 422, error: "Character save version is unsupported." };

      const synchronizedSave = mergeCampaignSave(characterSave, campaign.state);
      const encounterByPlace: Partial<Record<Save["place"], string>> = {
        forest: "Bamboo Bandit",
        valley: "Wild Boar",
        sect: "Outer Disciple",
        shrine: "Shrine Wraith",
        "river-town": "River Thug",
        "mountain-pass": "Mountain Wolf",
        "abandoned-mine": "Mine Raider",
        "hidden-grove": "Grove Warden",
      };
      if (campaignAction.type === "start-combat" && encounterByPlace[synchronizedSave.place] !== campaignAction.enemy) {
        return { ok: false as const, status: 400, error: "That encounter is not available in this location." };
      }
      const outcome = runCampaignAction(synchronizedSave, campaignAction);
      if (!outcome.ok) return { ok: false as const, status: 400, error: outcome.message };

      const members = await tx
        .select({ userId: campaignMembers.userId, role: campaignMembers.role, turnOrder: campaignMembers.turnOrder })
        .from(campaignMembers)
        .where(eq(campaignMembers.campaignId, id))
        .orderBy(asc(campaignMembers.turnOrder));
      const nextTurn = nextTurnUserId(members, session.user.id);
      const nextVersion = campaign.stateVersion + 1;
      const [updatedCharacter] = await tx
        .update(cloudCharacters)
        .set({
          name: outcome.save.name,
          gameVersion: outcome.save.version,
          payload: outcome.save,
          checksum: checksum(outcome.save),
          revision: sql`${cloudCharacters.revision} + 1`,
          updatedAt: new Date(),
        })
        .where(and(
          eq(cloudCharacters.id, character.id),
          eq(cloudCharacters.userId, session.user.id),
          eq(cloudCharacters.revision, character.revision),
        ))
        .returning({ revision: cloudCharacters.revision });
      if (!updatedCharacter) {
        return { ok: false as const, status: 409, error: "Character save changed elsewhere. Reload the cloud character before continuing." };
      }

      const world = pickCampaignWorld(outcome.save);
      const nextCampaignState = { ...campaign.state, ...world };
      await tx
        .update(campaigns)
        .set({
          state: nextCampaignState,
          scene: outcome.save.place,
          stateVersion: nextVersion,
          currentTurnUserId: nextTurn,
          updatedAt: new Date(),
        })
        .where(eq(campaigns.id, id));
      await tx
        .update(campaignMembers)
        .set({ lastSeenAt: new Date() })
        .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, session.user.id)));
      await tx.insert(campaignActions).values({
        id: randomUUID(),
        campaignId: id,
        actorUserId: session.user.id,
        baseVersion: body.baseVersion!,
        resultVersion: nextVersion,
        action: campaignAction,
        message: outcome.message,
      });
      return {
        ok: true as const,
        stateVersion: nextVersion,
        currentTurnUserId: nextTurn,
        message: outcome.message,
        save: outcome.save,
        world,
      };
    });
    if (!result.ok) return NextResponse.json(result, { status: result.status });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Campaign action could not be committed." }, { status: 503 });
  }
}
