# Release versioning

Atom uses Semantic Versioning in the form `MAJOR.MINOR.PATCH`. The current development line starts at `0.1.0`; this release establishes `0.1.1`.

## Version policy

- **Patch** (`0.1.x`): bug fixes, balance adjustments, small content additions, UI polish and compatible improvements. Existing saves should remain usable.
- **Minor** (`0.x.0`): substantial playable features, major content drops, new systems or meaningful expansions. While the game is pre-1.0, minor releases may still change quickly; save migrations and backups remain mandatory.
- **Major** (`1.0.0`): the first production-ready public release. We will move to 1.0.0 only when character progression, core story loops, persistence and recovery, combat, exploration, and the player-facing update process have passed release acceptance testing. It is not triggered by a date or by the number of features.
- After 1.0.0, normal SemVer rules apply: breaking changes increment MAJOR, backward-compatible features increment MINOR, and compatible fixes increment PATCH.

## Required release workflow

1. Update `package.json` version.
2. Add a matching `## [x.y.z] - YYYY-MM-DD` section at the top of `CHANGELOG.md`.
3. Write player-facing entries under clear categories. Each bullet must explain both the change and its practical player impact. State explicitly when a release has no gameplay or save changes.
4. Ensure the app updater can read the release notes for the target version.
5. Run lint, typecheck, unit tests, browser E2E and production build.
6. Merge only after all required checks pass.

The local updater uses full Git commit IDs internally to verify and apply the exact reviewed revision safely. Those identifiers are implementation details: the game UI, update notification and player changelog show semantic versions and human-readable release notes only.

## Changelog writing format

Use categories such as **Player experience**, **Gameplay and content**, **Progression**, **World and NPCs**, **Multiplayer**, **Performance**, **Fixes**, and **Save compatibility**.

Each bullet should use this format:

- **Player-visible change:** What changed, where it appears, and what the player can now do or expect.

Avoid raw commit subjects, file paths, developer jargon and commit hashes in player-facing notes.
