import { logEvent } from "@/server/logging";

type JsonEventStreamOptions<T> = {
  eventName: string;
  getSnapshot: () => T;
  errorMessage: string;
  intervalMs?: number;
  heartbeatMs?: number;
};

type EventStreamGlobal = typeof globalThis & { __atomActiveJsonEventStreams?: number };
const streamGlobal = globalThis as EventStreamGlobal;
export const MAX_ACTIVE_JSON_EVENT_STREAMS = 32;
const encoder = new TextEncoder();

function unavailableResponse(): Response {
  return Response.json(
    { error: "The live-update connection limit has been reached. Retry shortly." },
    { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "5" } },
  );
}

/** Stream changed JSON snapshots over SSE, with a process-wide connection ceiling. */
export function createJsonEventStream<T>(
  request: Request,
  options: JsonEventStreamOptions<T>,
): Response {
  const intervalMs = options.intervalMs ?? 5_000;
  const heartbeatMs = options.heartbeatMs ?? 15_000;

  if (!/^[a-z][a-z0-9-]*$/.test(options.eventName)) {
    throw new TypeError("SSE event names must be lowercase identifiers.");
  }
  if (!Number.isSafeInteger(intervalMs) || intervalMs < 250 || intervalMs > 60_000) {
    throw new RangeError("SSE polling interval must be between 250 and 60000 milliseconds.");
  }
  if (!Number.isSafeInteger(heartbeatMs) || heartbeatMs < 1_000 || heartbeatMs > 120_000) {
    throw new RangeError("SSE heartbeat interval must be between 1000 and 120000 milliseconds.");
  }

  if ((streamGlobal.__atomActiveJsonEventStreams ?? 0) >= MAX_ACTIVE_JSON_EVENT_STREAMS) {
    return unavailableResponse();
  }

  let closeStream: () => void = () => undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      streamGlobal.__atomActiveJsonEventStreams = (streamGlobal.__atomActiveJsonEventStreams ?? 0) + 1;
      let closed = false;
      let lastPayload: string | undefined;
      let errorSent = false;

      const stop = () => {
        if (closed) return;
        closed = true;
        clearInterval(pollTimer);
        clearInterval(heartbeatTimer);
        request.signal.removeEventListener("abort", onAbort);
        streamGlobal.__atomActiveJsonEventStreams = Math.max(0, (streamGlobal.__atomActiveJsonEventStreams ?? 1) - 1);
        try {
          controller.close();
        } catch {
          // The stream may already have been cancelled by the client.
        }
      };

      const enqueue = (chunk: string) => {
        if (closed) return false;
        try {
          controller.enqueue(encoder.encode(chunk));
          return true;
        } catch {
          stop();
          return false;
        }
      };

      const onAbort = () => stop();
      const publish = () => {
        if (closed) return;
        try {
          const payload = JSON.stringify(options.getSnapshot());
          const shouldPublish = payload !== lastPayload || errorSent;
          errorSent = false;
          if (!shouldPublish) return;
          lastPayload = payload;
          enqueue("event: " + options.eventName + "\ndata: " + payload + "\n\n");
        } catch (error) {
          if (!errorSent) {
            logEvent("warn", "http.event_stream.snapshot_failed", { eventName: options.eventName }, error);
            enqueue("event: stream-error\ndata: " + JSON.stringify({ error: options.errorMessage }) + "\n\n");
            errorSent = true;
          }
        }
      };

      const pollTimer = setInterval(publish, intervalMs);
      const heartbeatTimer = setInterval(() => enqueue(": heartbeat\n\n"), heartbeatMs);
      closeStream = stop;
      request.signal.addEventListener("abort", onAbort, { once: true });
      if (request.signal.aborted) {
        stop();
        return;
      }

      enqueue("retry: 3000\n\n");
      publish();
    },
    cancel() {
      closeStream();
    },
  });

  return new Response(stream, {
    headers: {
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Content-Type": "text/event-stream; charset=utf-8",
      "X-Accel-Buffering": "no",
    },
  });
}
