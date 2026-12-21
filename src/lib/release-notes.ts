export type ReleaseNote = {
  category: string;
  title: string;
  description: string;
};

/**
 * Atom has a user-facing release version with an optional fourth hotfix
 * component. This is intentionally separate from package.json's strict
 * three-part package version.
 */
const releaseVersionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\.([1-9]\d*))?$/;

type ReleaseVersion = readonly [bigint, bigint, bigint, bigint];

function parseReleaseVersion(value: string): ReleaseVersion | null {
  const match = releaseVersionPattern.exec(value);
  if (!match) return null;
  return [
    BigInt(match[1]),
    BigInt(match[2]),
    BigInt(match[3]),
    BigInt(match[4] ?? "0"),
  ];
}

export function isValidReleaseVersion(value: string): boolean {
  return parseReleaseVersion(value) !== null;
}

export type PackageReleaseMetadata = {
  version?: unknown;
  atomVersion?: unknown;
};

/** Prefer Atom's four-part display version; fall back for older builds. */
export function resolveReleaseVersion(metadata: PackageReleaseMetadata): string | null {
  if (metadata.atomVersion !== undefined) {
    return typeof metadata.atomVersion === "string" && isValidReleaseVersion(metadata.atomVersion)
      ? metadata.atomVersion
      : null;
  }
  return typeof metadata.version === "string" && isValidReleaseVersion(metadata.version)
    ? metadata.version
    : null;
}

export function parseReleaseNotes(markdown: string, version: string): ReleaseNote[] {
  if (!isValidReleaseVersion(version)) return [];

  const lines = markdown.split(/\r?\n/);
  const headingPattern = /^##\s+\[((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:\.[1-9]\d*)?)\](?:\s+-\s+.*)?$/;
  const start = lines.findIndex(line => {
    const match = headingPattern.exec(line.trim());
    return match !== null && match[1] === version;
  });
  if (start < 0) return [];

  const changes: ReleaseNote[] = [];
  let category = "Player update";
  for (const rawLine of lines.slice(start + 1)) {
    const line = rawLine.trim();
    if (/^##\s+\[/.test(line)) break;

    const categoryHeading = line.match(/^###\s+(.+)$/);
    if (categoryHeading) {
      category = categoryHeading[1].trim();
      continue;
    }

    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (!bullet) continue;

    const text = bullet[1].trim();
    const detail = text.match(/^\*\*(.+?):\*\*\s*(.+)$/)
      ?? text.match(/^\*\*(.+?)\*\*\s*[—:]\s*(.+)$/);
    changes.push({
      category,
      title: detail?.[1]?.trim() ?? text,
      description: detail?.[2]?.trim() ?? "See the release notes for details.",
    });
  }
  return changes;
}

export type ReleaseNoteGroup = {
  category: string;
  changes: ReleaseNote[];
};

export function groupReleaseNotes(changes: readonly ReleaseNote[]): ReleaseNoteGroup[] {
  const groups = new Map<string, ReleaseNote[]>();
  for (const change of changes) {
    const category = change.category.trim() || "Other improvements";
    const group = groups.get(category) ?? [];
    group.push(change);
    groups.set(category, group);
  }
  return [...groups.entries()].map(([category, groupedChanges]) => ({
    category,
    changes: groupedChanges,
  }));
}

export function summarizeReleaseNotes(changes: readonly ReleaseNote[]): string {
  if (changes.length === 0) return "No player-facing release notes are available.";
  const groups = groupReleaseNotes(changes);
  const areaLabel = groups.length === 1 ? "area" : "areas";
  const changeLabel = changes.length === 1 ? "improvement" : "improvements";
  return changes.length + " player-facing " + changeLabel + " across " + groups.length + " " + areaLabel + ".";
}

export function isGreaterVersion(next: string, current: string): boolean {
  const a = parseReleaseVersion(next);
  const b = parseReleaseVersion(current);
  if (!a || !b) return false;

  for (let index = 0; index < a.length; index += 1) {
    if (a[index] > b[index]) return true;
    if (a[index] < b[index]) return false;
  }
  return false;
}
