import assert from "node:assert/strict";
import testCase from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isGreaterVersion, parseReleaseNotes } from "./release-notes";

testCase("parses the exact dated release heading and player-facing categories", () => {
  const markdown = [
    "# Changelog",
    "",
    "## [0.1.2] - 2026-12-21",
    "",
    "### Gameplay",
    "- **New herb journal:** Players can review discovered herbs and their habitats.",
    "",
    "### Saves",
    "- **No save changes:** Existing characters remain compatible.",
    "",
    "## [0.1.1] - 2026-12-20",
    "- Older release.",
  ].join("\n");
  const notes = parseReleaseNotes(markdown, "0.1.2");

  assert.equal(notes.length, 2);
  assert.deepEqual(notes[0], {
    category: "Gameplay",
    title: "New herb journal",
    description: "Players can review discovered herbs and their habitats.",
  });
  assert.equal(notes[1].category, "Saves");
});

testCase("parses indented markdown headings and bullets", () => {
  const markdown = [
    "## [0.1.2] - 2026-12-21",
    "",
    "  ### Player experience",
    "  - **Update dialog:** Release notes remain visible.",
  ].join("\n");
  assert.deepEqual(parseReleaseNotes(markdown, "0.1.2"), [{
    category: "Player experience",
    title: "Update dialog",
    description: "Release notes remain visible.",
  }]);
});

testCase("matches an exact semantic version rather than a version prefix", () => {
  const markdown = [
    "## [0.1.20] - 2026-12-21",
    "- Wrong release.",
    "## [0.1.2] - 2026-12-21",
    "- Correct release.",
  ].join("\n");
  assert.deepEqual(parseReleaseNotes(markdown, "0.1.2"), [{
    category: "Player update",
    title: "Correct release.",
    description: "See the release notes for details.",
  }]);
});

testCase("returns no notes for missing or invalid release versions", () => {
  assert.deepEqual(parseReleaseNotes("## [0.1.0] - 2026-12-19\n- Old", "0.1.1"), []);
  assert.deepEqual(parseReleaseNotes("## [v0.1.2] - 2026-12-21\n- Note", "v0.1.2"), []);
  assert.deepEqual(parseReleaseNotes("## [01.2.3] - 2026-12-21\n- Note", "01.2.3"), []);
  assert.equal(isGreaterVersion("01.2.3", "1.2.2"), false);
});

testCase("compares stable semantic versions numerically", () => {
  assert.equal(isGreaterVersion("0.1.2", "0.1.1"), true);
  assert.equal(isGreaterVersion("0.2.0", "0.1.9"), true);
  assert.equal(isGreaterVersion("1.0.0", "0.9.9"), true);
  assert.equal(isGreaterVersion("0.1.2", "0.1.2"), false);
  assert.equal(isGreaterVersion("0.1.1", "0.1.2"), false);
  assert.equal(isGreaterVersion("v0.2.0", "0.1.9"), false);
});

testCase("compares large semantic version components without precision loss", () => {
  assert.equal(isGreaterVersion("9007199254740993.0.0", "9007199254740992.999.999"), true);
});

testCase("keeps package version and latest player changelog entry in sync", () => {
  const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as { version: string };
  const changelog = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");
  const latestHeading = changelog.split(/\r?\n/).find(line => /^##\s+\[/.test(line.trim()));
  assert.ok(latestHeading, "CHANGELOG.md must contain a release heading");
  const latestVersion = latestHeading!.trim().match(/^##\s+\[(\d+\.\d+\.\d+)\]/)?.[1];
  assert.equal(latestVersion, packageJson.version, "package.json version must match the newest changelog release");
  assert.ok(parseReleaseNotes(changelog, packageJson.version).length > 0, "the current release must contain player-facing notes");
});
