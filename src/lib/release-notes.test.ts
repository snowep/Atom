import assert from "node:assert/strict";
import testCase from "node:test";
import { isGreaterVersion, parseReleaseNotes } from "./release-notes";

testCase("parses dated release headings and player-facing categories", () => {
  const notes = parseReleaseNotes(`# Changelog

## [0.1.1] - 2026-12-20

### Gameplay
- **New herb journal:** Players can review discovered herbs and their habitats.

### Saves
- **No save changes:** Existing characters remain compatible.

## [0.1.0] - 2026-12-19
- Older release.
`, "0.1.1");

  assert.equal(notes.length, 2);
  assert.deepEqual(notes[0], {
    category: "Gameplay",
    title: "New herb journal",
    description: "Players can review discovered herbs and their habitats.",
  });
  assert.equal(notes[1].category, "Saves");
});

testCase("returns no notes when a version has no matching release entry", () => {
  assert.deepEqual(parseReleaseNotes("## [0.1.0] - 2026-12-19\n- Old", "0.1.1"), []);
});

testCase("compares stable semantic versions numerically", () => {
  assert.equal(isGreaterVersion("0.1.1", "0.1.0"), true);
  assert.equal(isGreaterVersion("0.2.0", "0.1.9"), true);
  assert.equal(isGreaterVersion("1.0.0", "0.9.9"), true);
  assert.equal(isGreaterVersion("0.1.1", "0.1.1"), false);
  assert.equal(isGreaterVersion("0.1.0", "0.1.1"), false);
  assert.equal(isGreaterVersion("v0.2.0", "0.1.9"), false);
});
