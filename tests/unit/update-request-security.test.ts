import { describe, expect, it } from "vitest";
import { isTrustedLoopbackRequest } from "@/server/updates/request-security";

function request(url: string, origin?: string): Request {
  const headers = new Headers();
  if (origin) headers.set("origin", origin);
  return new Request(url, { method: "POST", headers });
}

describe("updater loopback request security", () => {
  it("accepts same-origin IPv4 loopback requests", () => {
    expect(isTrustedLoopbackRequest(
      request("http://127.0.0.1:43123/api/updates/install", "http://127.0.0.1:43123"),
    )).toBe(true);
  });

  it("accepts same-origin localhost requests", () => {
    expect(isTrustedLoopbackRequest(
      request("http://localhost:43123/api/updates/install", "http://localhost:43123"),
    )).toBe(true);
  });

  it("accepts bracketed IPv6 loopback requests", () => {
    expect(isTrustedLoopbackRequest(
      request("http://[::1]:43123/api/updates/install", "http://[::1]:43123"),
    )).toBe(true);
  });

  it("rejects cross-origin, remote-host and missing-origin requests", () => {
    expect(isTrustedLoopbackRequest(
      request("http://127.0.0.1:43123/api/updates/install", "http://evil.example:43123"),
    )).toBe(false);
    expect(isTrustedLoopbackRequest(
      request("http://192.168.1.10:43123/api/updates/install", "http://192.168.1.10:43123"),
    )).toBe(false);
    expect(isTrustedLoopbackRequest(
      request("http://127.0.0.1:43123/api/updates/install"),
    )).toBe(false);
  });
});
