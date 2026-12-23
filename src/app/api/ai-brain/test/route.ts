import { NextResponse } from "next/server";
import { auth } from "@/../auth";
import { endpointFromProviderBase } from "@/lib/ai-brain/provider-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TestRequest = { baseUrl?: string; apiKey?: string; model?: string };

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ ok: false, message: "Sign in required." }, { status: 401 });

  let body: TestRequest;
  try { body = await request.json() as TestRequest; }
  catch { return NextResponse.json({ ok: false, message: "Invalid request body." }, { status: 400 }); }

  if (!body.baseUrl?.trim() || !body.model?.trim()) {
    return NextResponse.json({ ok: false, message: "API base URL and model identifier are required." }, { status: 400 });
  }
  if (!body.apiKey?.trim()) {
    return NextResponse.json({ ok: false, message: "Enter an API key before testing the connection." }, { status: 400 });
  }

  let endpoint: URL;
  try { endpoint = endpointFromProviderBase(body.baseUrl.trim()); }
  catch (error) {
    return NextResponse.json({ ok: false, message: error instanceof Error ? error.message : "Invalid provider URL." }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${body.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: body.model.trim(),
        messages: [{ role: "user", content: "Reply with the single word: connected" }],
        max_tokens: 12,
        temperature: 0,
      }),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      const safeStatus = response.status;
      return NextResponse.json({ ok: false, message: safeStatus === 401 || safeStatus === 403 ? "Authentication failed. Check the API key and provider permissions." : `Provider returned HTTP ${safeStatus}. Check the endpoint and model identifier.` }, { status: 502 });
    }
    const payload = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      return NextResponse.json({ ok: false, message: "The provider responded, but did not return a compatible chat-completion message." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, message: "Connection successful. The provider returned a valid chat-completion response." });
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "Connection timed out after 12 seconds."
      : "Could not connect. Verify the base URL, network access and provider availability.";
    return NextResponse.json({ ok: false, message }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
