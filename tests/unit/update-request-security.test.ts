import { describe, expect, it } from "vitest";
import { isTrustedLoopbackRequest } from "@/server/updates/request-security";

function request(url: string, origin?: string, host?: string): Request {
  const headers = new Headers();
  if (origin) headers.set("origin", origin);
  if (host) headers.set("host", host);
  return new Request(url, { method: "POST", headers });
}

describe("updater loopback request security", () => {
  it("accepts the browser-facing dynamic IPv4 loopback port even when Next reconstructs request.url", () => {
    expect(isTrustedLoopbackRequest(
      request("http://localhost:3000/api/updates/install", "http://127.0.0.1:63746", "127.0.0.1:63746"),
    )).toBe(true);
  });

  it("accepts same-origin IPv4 loopback requests", () => {
    expect(isTrustedLoopbackRequest(
      request("http://127.0.0.1:43123/api/updates/install", "http://127.0.0.1:43123", "127.0.0.1:43123"),
    )).toBe(true);
  });

  it("accepts same-origin localhost requests", () => {
    expect(isTrustedLoopbackRequest(
      request("http://localhost:43123/api/updates/install", "http://localhost:43123", "localhost:43123"),
    )).toBe(true);
  });

  it("accepts bracketed IPv6 loopback requests", () => {
    expect(isTrustedLoopbackRequest(
      request("http://[::1]:43123/api/updates/install", "http://[::1]:43123", "[::1]:43123"),
    )).toBe(true);
  });

  it("rejects cross-origin, remote-host and missing security headers", () => {
    expect(isTrustedLoopbackRequest(
      request("http://localhost:3000/api/updates/install", "http://evil.example:43123", "127.0.0.1:43123"),
    )).toBe(false);
    expect(isTrustedLoopbackRequest(
      request("http://localhost:3000/api/updates/install", "http://192.168.1.10:43123", "192.168.1.10:43123"),
    )).toBe(false);
    expect(isTrustedLoopbackRequest(
      request("http://localhost:3000/api/updates/install", "http://127.0.0.1:43123", "127.0.0.1:43124"),
    )).toBe(false);
    expect(isTrustedLoopbackRequest(
      request("http://localhost:3000/api/updates/install", "http://127.0.0.1:43123"),
    )).toBe(false);
    expect(isTrustedLoopbackRequest(
      request("http://localhost:3000/api/updates/install"),
    )).toBe(false);
  });
});
