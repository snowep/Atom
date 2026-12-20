export type ReleaseNote = {
  category: string;
  title: string;
  description: string;
};

const stableVersionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function parseReleaseNotes(markdown: string, version: string): ReleaseNote[] {
  if (!stableVersionPattern.test(version)) return [];

  const lines = markdown.split(/\r?\n/);
  const headingPattern = /^##\s+\[(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)\](?:\s+-\s+.*)?$/;
  const start = lines.findIndex(line => {
    const heading = line.trim();
    const match = headingPattern.exec(heading);
    return match !== null && match[1] + "." + match[2] + "." + match[3] === version;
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

export function isGreaterVersion(next: string, current: string): boolean {
  const parse = (value: string) => {
    if (!stableVersionPattern.test(value)) return null;
    return value.split(".").map(part => BigInt(part));
  };
  const a = parse(next);
  const b = parse(current);
  if (!a || !b) return false;

  for (let index = 0; index < 3; index += 1) {
    if (a[index] > b[index]) return true;
    if (a[index] < b[index]) return false;
  }
  return false;
}
