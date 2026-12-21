# Release versioning

Atom has two version identifiers: `package.json.version` remains a standard three-part SemVer version for Node tooling, while `package.json.atomVersion` is the player-facing game version and supports `MAJOR.MINOR.PATCH` plus an optional fourth hotfix component (`MAJOR.MINOR.PATCH.HOTFIX`). The current application release baseline is `0.1.6.1`.

The optional fourth component is an Atom-specific release extension, not strict Semantic Versioning. It allows fixes to ship on an existing feature release line without pretending that a new feature release has been delivered.

**Legacy updater compatibility:** Atom v0.1.5 and earlier read only `package.json.version`; they do not read `atomVersion`. The v0.1.6.1 bootstrap therefore keeps `package.json.version` at `0.1.6` while setting `atomVersion` to `0.1.6.1`. This lets those installations recognize the three-part `0.1.6` release and install the updater that understands `atomVersion`. Keep the package version aligned with the first three components for feature releases; four-part hotfixes may keep the same package version once the compatible updater is installed.

## Version policy

- **Hotfix / patch** (`0.1.6.x`): compatible bug fixes, security fixes, crash fixes, updater fixes, balance corrections and small adjustments to the current `0.1.6` feature release. Start at `0.1.6.1` and increment the fourth component for each subsequent hotfix. Existing saves must remain compatible unless a separately reviewed migration is unavoidable.
- **Feature release** (`0.1.7`): the next planned playable feature/content milestone. It sorts after every `0.1.6.x` hotfix, including `0.1.6.99`.
- **Minor release** (`0.x.0`): substantial playable features, major content drops, new systems or meaningful expansions when the release plan calls for a minor increment.
- **Major release** (`1.0.0`): the first production-ready public release. Move to 1.0.0 only when character progression, core story loops, persistence and recovery, combat, exploration and the player-facing update process have passed release acceptance testing. It is not triggered by a date or feature count.
- After 1.0.0, use standard SemVer for the three-component release line; the optional fourth component remains reserved for an explicitly published Atom hotfix train when needed.

Version ordering compares all four numeric components, treating an omitted hotfix component as zero. Examples:

| Version | Meaning | Relative order |
|---|---|---|
| `0.1.6` | Feature baseline | Before `0.1.6.1` |
| `0.1.6.1` | First hotfix | After `0.1.6` |
| `0.1.6.2` | Second hotfix | After `0.1.6.1` |
| `0.1.7` | Next feature release | After every `0.1.6.x` release |

Do not publish a fourth component of zero or use leading zeros. Examples such as `0.1.6.0`, `0.1.6.01` and `0.1.6.1.1` are invalid.

## Required release workflow

1. Update `package.json.atomVersion` for every Atom release. Keep `package.json.version` as a valid three-part SemVer version aligned to the first three components of the app version. This is required for older installations that only read `version`.
2. Add an exact matching heading at the top of `CHANGELOG.md`: `## [x.y.z] - YYYY-MM-DD` or `## [x.y.z.n] - YYYY-MM-DD`.
3. Write player-facing entries under clear categories. Each bullet must explain both the change and its practical player impact. State explicitly when a release has no gameplay or save changes.
4. Ensure the app updater can parse the exact release notes for the target version.
5. Run lint, typecheck, unit tests, browser E2E and production build.
6. Merge only after all required checks pass. The release workflow publishes a `v<version>` Git tag, including four-component hotfix tags.

The local updater reads `atomVersion` (falling back to `version` for older builds), fetches `main` `HEAD`, checks that it is a fast-forward, validates the exact reviewed version and matching changelog, and applies only the reviewed commit. Four-component hotfixes follow the same safety process as feature releases. Full Git commit IDs remain internal implementation details; the game UI, update notification and player changelog show the version and human-readable notes only.

## Changelog writing format

Use categories such as **Player experience**, **Gameplay and content**, **Progression**, **World and NPCs**, **Multiplayer**, **Performance**, **Fixes** and **Save compatibility**.

Each bullet should use this format:

- **Player-visible change:** What changed, where it appears, and what the player can now do or expect.

Write one concise, player-visible summary for each meaningful outcome. Combine related code changes into a single entry instead of listing one bullet per commit or pull request. Avoid raw commit subjects, file paths, developer jargon and commit hashes in player-facing notes.
