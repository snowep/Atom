const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/^\[|\]$/g, "");
}

export function isTrustedLoopbackRequest(request: Pick<Request, "url" | "headers">): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    const requestUrl = new URL(request.url);
    const originUrl = new URL(origin);
    const originHost = normalizeHostname(originUrl.hostname);
    const requestHost = normalizeHostname(requestUrl.hostname);

    return originUrl.origin === requestUrl.origin &&
      LOOPBACK_HOSTS.has(originHost) &&
      LOOPBACK_HOSTS.has(requestHost);
  } catch {
    return false;
  }
}
