import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const localDir = join(process.cwd(), ".local");
const statusPath = join(localDir, "update-status.json");
const requestPath = join(localDir, "update-request.json");

function isLoopbackRequest(request: NextRequest) {
  const host = request.headers.get("host")?.toLowerCase() ?? "";
  const forwardedHost = request.headers.get("x-forwarded-host")?.toLowerCase();
  const allowed = (value: string) => value === "localhost" || value.startsWith("localhost:") || value === "127.0.0.1" || value.startsWith("127.0.0.1:") || value === "[::1]" || value.startsWith("[::1]:");
  return allowed(host) && (!forwardedHost || allowed(forwardedHost));
}
function emptyStatus() {
  return { available: false, currentVersion: "unknown", targetVersion: "unknown", targetCommit: "", changelog: [], checkedAt: "", applying: false };
}
export async function GET(request: NextRequest) {
  if (!isLoopbackRequest(request)) return NextResponse.json({ error: "The local updater is only available from this computer." }, { status: 403 });
  try { return NextResponse.json(JSON.parse(await readFile(statusPath, "utf8")), { headers: { "Cache-Control": "no-store" } }); }
  catch { return NextResponse.json(emptyStatus(), { headers: { "Cache-Control": "no-store" } }); }
}
export async function POST(request: NextRequest) {
  if (!isLoopbackRequest(request)) return NextResponse.json({ error: "The local updater is only available from this computer." }, { status: 403 });
  const body = await request.json().catch(() => null) as { action?: string } | null;
  if (body?.action !== "check" && body?.action !== "apply") return NextResponse.json({ error: "Unsupported updater action." }, { status: 400 });
  await mkdir(localDir, { recursive: true });
  try { await readFile(requestPath, "utf8"); return NextResponse.json({ error: "An updater request is already pending." }, { status: 409 }); }
  catch { /* No pending request; publish the action atomically below. */ }
  const temporaryPath = `${requestPath}.tmp`;
  await writeFile(temporaryPath, JSON.stringify({ action: body.action }), "utf8");
  await rename(temporaryPath, requestPath);
  return NextResponse.json({ message: body.action === "check" ? "Update check requested." : "Update installation requested." }, { status: 202 });
}
