import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/../auth";
import { restore } from "@/jianghu/engine";
import { getCloudDatabase } from "@/lib/cloud-db";
import { cloudCharacters } from "@/lib/cloud-db/schema";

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
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud account storage is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const { db } = getCloudDatabase();
    const rows = await db
      .select({
        id: cloudCharacters.id,
        name: cloudCharacters.name,
        gameVersion: cloudCharacters.gameVersion,
        revision: cloudCharacters.revision,
        updatedAt: cloudCharacters.updatedAt,
      })
      .from(cloudCharacters)
      .where(eq(cloudCharacters.userId, session.user.id))
      .orderBy(desc(cloudCharacters.updatedAt));
    return NextResponse.json({ characters: rows });
  } catch {
    return NextResponse.json({ error: "Cloud character storage is not configured." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!process.env.AUTH_DRIZZLE_URL) return NextResponse.json({ error: "Cloud account storage is not configured." }, { status: 503 });
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const body = await request.json() as { save?: unknown };
    const save = restore(JSON.stringify(body.save ?? null));
    if (!save) return NextResponse.json({ error: "Invalid character save." }, { status: 400 });
    const { db } = getCloudDatabase();
    const id = randomUUID();
    const payload = JSON.parse(stableStringify(save));
    const [created] = await db
      .insert(cloudCharacters)
      .values({
        id,
        userId: session.user.id,
        name: save.name,
        gameVersion: save.version,
        revision: 1,
        payload,
        checksum: checksum(payload),
      })
      .returning({ id: cloudCharacters.id, revision: cloudCharacters.revision });
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Cloud character save failed." }, { status: 503 });
  }
}
