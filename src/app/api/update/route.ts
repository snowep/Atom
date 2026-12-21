import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

const localDir = join(process.cwd(), ".local");
const statusPath = join(localDir, "update-status.json");
const requestPath = join(localDir, "update-request.json");
type Change = { category: string; title: string; description: string };
type Status = {
  available: boolean;
  currentVersion: string;
  targetVersion: string;
  targetCommit: string;
  changelog: Change[];
  checkedAt: string;
  applying: boolean;
  appliedVersion?: string;
  error?: string;
  blockedReason?: string;
};
const empty: Status = {
  available: false, currentVersion: "unknown", targetVersion: "unknown",
  targetCommit: "", changelog: [], checkedAt: "", applying: false,
};

export async function GET() {
  let status = empty;
  try { status = JSON.parse(await readFile(statusPath, "utf8")) as Status; } catch { /* Created by updater after first check. */ }
  const { targetCommit, ...playerStatus } = status;
  void targetCommit;
  return NextResponse.json(playerStatus, { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return NextResponse.json({ error: "Cross-origin update requests are not allowed." }, { status: 403 });
  let action: unknown;
  try { ({ action } = await request.json() as { action?: unknown }); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  if (action !== "check" && action !== "apply") return NextResponse.json({ error: "Unsupported update action." }, { status: 400 });
  let status = empty;
  try { status = JSON.parse(await readFile(statusPath, "utf8")) as Status; } catch { /* First manual check is allowed. */ }
  if (status.applying) return NextResponse.json({ error: "An update is already being applied." }, { status: 409 });
  if (action === "apply" && (!status.available || !status.targetCommit || status.blockedReason || !status.changelog.length)) return NextResponse.json({ error: status.blockedReason ?? "No documented update is available." }, { status: 409 });
  await mkdir(localDir, { recursive: true });
  try {
    await writeFile(requestPath, JSON.stringify({ action, requestedAt: new Date().toISOString() }), { encoding: "utf8", flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      return NextResponse.json({ error: "An update request is already queued." }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json({ accepted: true, action }, { status: 202 });
}
