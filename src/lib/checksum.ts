import { createHash } from "node:crypto";

export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(object[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export function checksumSerialized(serialized: string): string {
  return createHash("sha256").update(serialized).digest("hex");
}

export function checksum(value: unknown): string {
  return checksumSerialized(stableStringify(value));
}
