import assert from "node:assert/strict";
import testCase from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  groupReleaseNotes,
  isGreaterVersion,
  isValidReleaseVersion,
  parseReleaseNotes,
  resolveReleaseVersion,
  summarizeReleaseNotes,
} from "./release-notes";

testCase("parses exact dated release headings and player-facing categories", () => {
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

testCase("matches an exact release version rather than a version prefix", () => {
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

testCase("compares stable and hotfix release versions numerically", () => {
  assert.equal(isGreaterVersion("0.1.2", "0.1.1"), true);
  assert.equal(isGreaterVersion("0.2.0", "0.1.9"), true);
  assert.equal(isGreaterVersion("1.0.0", "0.9.9"), true);
  assert.equal(isGreaterVersion("0.1.2", "0.1.2"), false);
  assert.equal(isGreaterVersion("0.1.1", "0.1.2"), false);
  assert.equal(isGreaterVersion("v0.2.0", "0.1.9"), false);
  assert.equal(isGreaterVersion("0.1.6.1", "0.1.6"), true);
  assert.equal(isGreaterVersion("0.1.6.2", "0.1.6.1"), true);
  assert.equal(isGreaterVersion("0.1.6.10", "0.1.6.9"), true);
  assert.equal(isGreaterVersion("0.1.7", "0.1.6.99"), true);
  assert.equal(isGreaterVersion("0.1.6.1", "0.1.6.2"), false);
  assert.equal(isGreaterVersion("0.1.6", "0.1.6.1"), false);
  assert.equal(isGreaterVersion("0.1.7.1", "0.1.7"), true);
});

testCase("validates Atom release versions without ambiguous zero or leading-zero components", () => {
  assert.equal(isValidReleaseVersion("0.1.6"), true);
  assert.equal(isValidReleaseVersion("0.1.6.1"), true);
  assert.equal(isValidReleaseVersion("0.1.6.10"), true);
  assert.equal(isValidReleaseVersion("0.1.6.0"), true);
  assert.equal(isValidReleaseVersion("0.1.6.01"), false);
  assert.equal(isValidReleaseVersion("0.1.06.1"), false);
  assert.equal(isValidReleaseVersion("0.1.6.1.1"), false);
  assert.equal(isValidReleaseVersion("v0.1.6.1"), false);
});

testCase("resolves Atom's application version separately from the package version", () => {
  assert.equal(resolveReleaseVersion({ version: "0.1.5" }), "0.1.5");
  assert.equal(resolveReleaseVersion({ version: "0.1.5", atomVersion: "0.1.6.2" }), "0.1.6.2");
  assert.equal(resolveReleaseVersion({ version: "0.1.5", atomVersion: "0.1.6.0" }), "0.1.6.0");
  assert.equal(resolveReleaseVersion({ version: "invalid" }), null);
});

testCase("groups detailed notes by player-facing area and summarizes the update", () => {
  const notes = [
    { category: "Gameplay", title: "Story checks", description: "Choices can now call for a skill check." },
    { category: "Gameplay", title: "Combat rules", description: "Critical hits roll damage dice twice." },
    { category: "Stability", title: "Safer updates", description: "The updater validates the exact release." },
  ];
  const groups = groupReleaseNotes(notes);
  assert.deepEqual(groups.map(group => [group.category, group.changes.length]), [
    ["Gameplay", 2],
    ["Stability", 1],
  ]);
  assert.equal(summarizeReleaseNotes(notes), "3 player-facing improvements across 2 areas.");
  assert.equal(summarizeReleaseNotes([]), "No player-facing release notes are available.");
});

testCase("parses four-part feature releases with a zero patch component", () => {
  const markdown = [
    "## [0.3.0.0] - 2026-12-23",
    "",
    "### Features",
    "- **Illustrated Jianghu:** The major pixel-art foundation is available.",
  ].join("\n");
  assert.equal(isValidReleaseVersion("0.3.0.0"), true);
  assert.deepEqual(parseReleaseNotes(markdown, "0.3.0.0"), [{
    category: "Features",
    title: "Illustrated Jianghu",
    description: "The major pixel-art foundation is available.",
  }]);
});

testCase("parses exact four-part hotfix release notes", () => {
  const markdown = [
    "## [0.1.6.2] - 2026-12-22",
    "",
    "### Fixes",
    "- **Updater hotfix:** Players can install a compatible fix without waiting for 0.1.7.",
    "",
    "## [0.1.6.1] - 2026-12-21",
    "- Earlier hotfix.",
  ].join("\n");

  assert.deepEqual(parseReleaseNotes(markdown, "0.1.6.2"), [{
    category: "Fixes",
    title: "Updater hotfix",
    description: "Players can install a compatible fix without waiting for 0.1.7.",
  }]);
  assert.deepEqual(parseReleaseNotes(markdown, "0.1.6"), []);
});

testCase("updater accepts, validates and reports a four-part hotfix release", () => {
  const installedPackage = { version: "0.1.21", atomVersion: "0.1.21" };
  const hotfixPackage = { version: "0.1.21", atomVersion: "0.1.21.1" };
  const currentVersion = resolveReleaseVersion(installedPackage);
  const targetVersion = resolveReleaseVersion(hotfixPackage);
  const changelog = [
    "## [0.1.21.1] - 2026-12-22",
    "",
    "### Hotfix",
    "- **Updater patch:** This four-part release can be installed independently of 0.1.22.",
  ].join("\n");

  assert.equal(currentVersion, "0.1.21");
  assert.equal(targetVersion, "0.1.21.1");
  assert.equal(isGreaterVersion(targetVersion!, currentVersion!), true);
  assert.deepEqual(parseReleaseNotes(changelog, targetVersion!), [{
    category: "Hotfix",
    title: "Updater patch",
    description: "This four-part release can be installed independently of 0.1.22.",
  }]);

  // Atom's package manager version stays three-part for compatibility;
  // the updater reports the installed application version from atomVersion.
  assert.match(hotfixPackage.version, /^\d+\.\d+\.\d+$/);
  assert.equal(resolveReleaseVersion(hotfixPackage), "0.1.21.1");
});

testCase("keeps the Atom application version and latest player changelog entry in sync", () => {
  const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
    version: string;
    atomVersion?: string;
  };
  const appVersion = resolveReleaseVersion(packageJson);
  const changelog = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");
  const latestHeading = changelog.split(/\r?\n/).find(line => /^##\s+\[/.test(line.trim()));
  assert.ok(latestHeading, "CHANGELOG.md must contain a release heading");
  const latestVersion = latestHeading!.trim().match(/^##\s+\[(\d+\.\d+\.\d+(?:\.(?:0|[1-9]\d*))?)\]/)?.[1];
  assert.equal(latestVersion, appVersion, "Atom app version must match the newest changelog release");
  assert.ok(appVersion, "package.json must contain a valid Atom app version");
  assert.ok(parseReleaseNotes(changelog, appVersion!).length > 0, "the current release must contain player-facing notes");
});

testCase("keeps the legacy updater's three-part version and changelog discoverable", () => {
  const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
    version: string;
    atomVersion?: string;
  };
  const appVersion = resolveReleaseVersion(packageJson);
  const changelog = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");

  assert.match(packageJson.version, /^\d+\.\d+\.\d+$/, "legacy updater requires a three-part package version");
  assert.ok(appVersion, "Atom application version must be valid");
  assert.equal(
    packageJson.version,
    appVersion!.split(".").slice(0, 3).join("."),
    "legacy updater package version must match the app version's three-part release line",
  );
  assert.ok(
    parseReleaseNotes(changelog, appVersion!).length > 0,
    "the current updater must discover notes using the full Atom application version",
  );
});
