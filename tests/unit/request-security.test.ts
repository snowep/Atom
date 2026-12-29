import { describe, expect, it } from "vitest";
import {
  isSameOriginLocalRequest,
  readRequestBodyWithLimit,
  RequestBodyTooLargeError,
} from "@/server/http/request-security";

describe("local destructive-request protection", () => {
  it("accepts only an exact same-origin local request", () => {
    expect(isSameOriginLocalRequest(new Request("http://127.0.0.1:3000/api/save/import", {
      method: "POST",
      headers: { Origin: "http://127.0.0.1:3000", "Sec-Fetch-Site": "same-origin" },
    }))).toBe(true);
    expect(isSameOriginLocalRequest(new Request("http://127.0.0.1:3000/api/save/import", {
      method: "POST",
      headers: { Origin: "https://attacker.example", "Sec-Fetch-Site": "cross-site" },
    }))).toBe(false);
    expect(isSameOriginLocalRequest(new Request("http://127.0.0.1:3000/api/save/import", {
      method: "POST",
    }))).toBe(false);
    expect(isSameOriginLocalRequest(new Request("https://example.com/api/save/import", {
      method: "POST",
      headers: { Origin: "https://example.com" },
    }))).toBe(false);
  });

  it("accepts same-origin Referer with same-origin Fetch Metadata when Origin is omitted", () => {
    expect(isSameOriginLocalRequest(new Request("http://127.0.0.1:3100/api/save/import", {
      method: "POST",
      headers: {
        Referer: "http://127.0.0.1:3100/save-management",
        "Sec-Fetch-Site": "same-origin",
      },
    }))).toBe(true);
  });

  it("rejects a cross-origin Referer when Origin is omitted", () => {
    expect(isSameOriginLocalRequest(new Request("http://127.0.0.1:3100/api/save/import", {
      method: "POST",
      headers: {
        Referer: "https://attacker.example/trigger",
        "Sec-Fetch-Site": "cross-site",
      },
    }))).toBe(false);
  });

  // Next may normalize Request.url; the inbound Host preserves the browser authority.\n  it("compares browser origin with the inbound Host when Next normalizes request URL", () => {
    expect(isSameOriginLocalRequest(new Request("http://localhost:3100/api/save/import", {
      method: "POST",
      headers: {
        Host: "127.0.0.1:3100",
        Origin: "http://127.0.0.1:3100",
        "Sec-Fetch-Site": "same-origin",
      },
    }))).toBe(true);
  });

  it("rejects a browser origin that does not match the inbound Host", () => {
    expect(isSameOriginLocalRequest(new Request("http://localhost:3100/api/save/import", {
      method: "POST",
      headers: {
        Host: "127.0.0.1:3100",
        Origin: "http://localhost:3100",
        "Sec-Fetch-Site": "same-origin",
      },
    }))).toBe(false);
  });

  it("rejects a matching loopback hostname with a different port", () => {
    expect(isSameOriginLocalRequest(new Request("http://127.0.0.1:3100/api/save/import", {
      method: "POST",
      headers: { Origin: "http://127.0.0.1:3101", "Sec-Fetch-Site": "same-origin" },
    }))).toBe(false);
  });

  it("rejects cross-site fetch metadata even when the Origin header matches", () => {
    expect(isSameOriginLocalRequest(new Request("http://localhost:3000/api/save/import", {
      method: "POST",
      headers: { Origin: "http://localhost:3000", "Sec-Fetch-Site": "cross-site" },
    }))).toBe(false);
  });

  it("rejects a declared oversized body before reading it", async () => {
    const request = new Request("http://localhost/import", {
      method: "POST",
      headers: { "Content-Length": "101" },
      body: "x".repeat(101),
    });
    await expect(readRequestBodyWithLimit(request, 100)).rejects.toBeInstanceOf(RequestBodyTooLargeError);
  });

  it("enforces the limit while streaming when content length is absent", async () => {
    const request = new Request("http://localhost/import", {
      method: "POST",
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array(60));
          controller.enqueue(new Uint8Array(60));
          controller.close();
        },
      }),
      duplex: "half",
    } as RequestInit);
    await expect(readRequestBodyWithLimit(request, 100)).rejects.toBeInstanceOf(RequestBodyTooLargeError);
  });

  it("accepts a body exactly at the configured byte limit", async () => {
    const request = new Request("http://localhost/import", {
      method: "POST",
      body: new Uint8Array(100),
    });
    const bounded = await readRequestBodyWithLimit(request, 100);
    expect((await bounded.arrayBuffer()).byteLength).toBe(100);
  });

  it("returns a bounded replayable request body", async () => {
    const request = new Request("http://localhost/import", { method: "POST", body: "save-data" });
    const bounded = await readRequestBodyWithLimit(request, 100);
    expect(await bounded.text()).toBe("save-data");
  });
});
