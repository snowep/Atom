const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/^\[|\]$/g, "");
}

/**
 * Next.js may expose a reconstructed request.url whose host/port differs from
 * the browser-facing listener. The HTTP Host header is the authority received
 * by the local server, so compare Origin against that instead of request.url.
 */
export function isTrustedLoopbackRequest(
  request: Pick<Request, "url" | "headers">,
): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;

  try {
    const originUrl = new URL(origin);
    if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") return false;
    if (originUrl.username || originUrl.password) return false;

    const hostUrl = new URL(originUrl.protocol + "//" + host);
    const originHost = normalizeHostname(originUrl.hostname);
    const requestHost = normalizeHostname(hostUrl.hostname);

    return originUrl.host === hostUrl.host &&
      LOOPBACK_HOSTS.has(originHost) &&
      LOOPBACK_HOSTS.has(requestHost);
  } catch {
    return false;
  }
}
