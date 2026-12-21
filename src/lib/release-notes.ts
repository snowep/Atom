export type ReleaseNote = {
  category: string;
  title: string;
  description: string;
};

/**
 * Atom release versions use MAJOR.MINOR.PATCH with an optional fourth
 * HOTFIX component. The fourth component is an Atom release-channel
 * extension, not strict SemVer: 0.1.6.1 follows 0.1.6 and precedes 0.1.7.
 */
const releaseVersionPattern = /^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:\\.([1-9]\\d*))?$/;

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

export function parseReleaseNotes(markdown: string, version: string): ReleaseNote[] {
  if (!isValidReleaseVersion(version)) return [];

  const lines = markdown.split(/\\r?\\n/);
  const headingPattern = /^##\\s+\\[((?:0|[1-9]\\d*)\\.(?:0|[1-9]\\d*)\\.(?:0|[1-9]\\d*)(?:\\.[1-9]\\d*)?)\\](?:\\s+-\\s+.*)?$/;
  const start = lines.findIndex(line => {
    const heading = line.trim();
    const match = headingPattern.exec(heading);
    return match !== null && match[1] === version;
  });
  if (start < 0) return [];

  const changes: ReleaseNote[] = [];
  let category = "Player update";
  for (const rawLine of lines.slice(start + 1)) {
    const line = rawLine.trim();
    if (/^##\\s+\\[/.test(line)) break;

    const categoryHeading = line.match(/^###\\s+(.+)$/);
    if (categoryHeading) {
      category = categoryHeading[1].trim();
      continue;
    }

    const bullet = line.match(/^[-*]\\s+(.+)$/);
    if (!bullet) continue;

    const text = bullet[1].trim();
    const detail = text.match(/^\\*\\*(.+?):\\*\\*\\s*(.+)$/)
      ?? text.match(/^\\*\\*(.+?)\\*\\*\\s*[—:]\\s*(.+)$/);
    changes.push({
      category,
      title: detail?.[1]?.trim() ?? text,
      description: detail?.[2]?.trim() ?? "See the release notes for details.",
    });
  }
  return changes;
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
