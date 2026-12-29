export class RequestBodyTooLargeError extends Error {
  constructor() {
    super("Request body exceeds the configured size limit.");
    this.name = "RequestBodyTooLargeError";
  }
}

/** Only same-origin browser requests to the local Atom server may perform destructive actions. */
export function isSameOriginLocalRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  // Some browser engines omit Origin on same-origin fetches. A same-origin
  // Referer plus Fetch Metadata provides an equivalent browser provenance check.
  const source = origin ?? referer;
  if (!source) return false;
  try {
    const requestUrl = new URL(request.url);
    // Next's request URL can be normalized independently of the browser's
    // authority. Compare against the actual inbound Host header when present.
    const hostHeader = request.headers.get("host");
    const requestOrigin = new URL(
      requestUrl.protocol + "//" + (hostHeader ?? requestUrl.host),
    );
    const sourceUrl = new URL(source);
    const localHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
    if (!localHosts.has(requestUrl.hostname) || !localHosts.has(requestOrigin.hostname) ||
        !localHosts.has(sourceUrl.hostname)) return false;
    if (sourceUrl.origin !== requestOrigin.origin) return false;
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite !== null && fetchSite !== "same-origin") return false;
    // If Origin is absent, require browser Fetch Metadata as well as Referer.
    if (origin === null && fetchSite !== "same-origin") return false;
    return true;
  } catch {
    return false;
  }
}

/** Buffers a request body with a hard streaming limit before invoking multipart parsing. */
export async function readRequestBodyWithLimit(request: Request, maxBytes: number): Promise<Request> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("Request body limit must be a positive safe integer.");
  }
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null && (!/^\\d+$/.test(contentLength) || Number(contentLength) > maxBytes)) {
    throw new RequestBodyTooLargeError();
  }
  if (!request.body) return new Request(request.url, { method: request.method, headers: request.headers });

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new RequestBodyTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new Request(request.url, { method: request.method, headers: request.headers, body: body as BodyInit });
}
