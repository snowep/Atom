export type ReleaseNote = {
  category: string;
  title: string;
  description: string;
};

export function parseReleaseNotes(markdown: string, version: string): ReleaseNote[] {
  const lines = markdown.split(/\r?\n/);
  const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const heading = new RegExp(`^## \\\\\[${escapedVersion}\\\\\](?:\\\\s+-.*)?$`);
  const start = lines.findIndex(line => heading.test(line.trim()));
  if (start < 0) return [];

  const changes: ReleaseNote[] = [];
  let category = "Player update";
  for (const line of lines.slice(start + 1)) {
    if (/^## \[/.test(line.trim())) break;
    const categoryHeading = line.match(/^###\s+(.+)$/);
    if (categoryHeading) {
      category = categoryHeading[1].trim();
      continue;
    }
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (!bullet) continue;
    const text = bullet[1].trim();
    const detail = text.match(/^\*\*(.+?)\*\*\s*[—:]\s*(.+)$/);
    changes.push({
      category,
      title: detail?.[1] ?? text,
      description: detail?.[2] ?? "See the release notes for details.",
    });
  }
  return changes;
}

export function isGreaterVersion(next: string, current: string): boolean {
  const parse = (value: string) => value.match(/^(\d+)\.(\d+)\.(\d+)$/)?.slice(1).map(Number);
  const a = parse(next);
  const b = parse(current);
  if (!a || !b) return false;
  for (let index = 0; index < 3; index += 1) {
    if (a[index] > b[index]) return true;
    if (a[index] < b[index]) return false;
  }
  return false;
}
