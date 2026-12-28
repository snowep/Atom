import { getWorldSnapshot } from "@/server/game/world";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json({ world: getWorldSnapshot() }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "The living world could not be loaded. Check the local Atom logs." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
