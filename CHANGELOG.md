# Changelog

All notable player-facing application changes will be recorded here.

## v0.2.1.0 — Direct client updater (development build)

### Added
- Download & Update action in the Atom client for the latest successful main-branch Windows build.
- Server-side installer discovery tied to the exact main commit and CI run.
- Direct public installer download, size validation, SHA-256 verification, safe extraction, and interactive installer launch.
- Windows CI coverage for the real installer ZIP extraction path.

### Changed
- Update notifications now offer a direct client download only when the exact published installer is present, unexpired, and has a valid SHA-256 digest.
- The updater keeps the normal interactive Windows installer wizard; the user confirms installation before the app is replaced.

### Notes
- Development build v0.2.1.0; no stable release tag is created.
- Existing v0.2.0.0 installations need one manual bootstrap installer run because that version does not contain the Download & Update client code. Subsequent updates can be started directly inside Atom.


## v0.2.0.0 — M1 Character and Rules Engine (development build)

### Added
- Persistent character creation and save/load with six adapted attributes and four Atom-original martial paths.
- DiceEngine with standard polyhedral dice, percentile d100, d3 conversion, safe expressions and auditable roll records.
- Ability checks, saving throws, attack rolls, damage and critical-hit resolution.
- XP progression, level-up health and Hit-Dice changes, and idempotent reward events.
- Health, healing, Short/Long Rest recovery, persistent conditions and rule/combat histories.
- Inventory and equipment persistence, Armor Class recalculation, weapon properties, grip, versatile damage, thrown/ranged distance and range penalties.
- SRD 5.2.1 rule traceability with case-level test references.
- Validated-main-build update notification that links to the CI published installer only after all required jobs pass.

### Changed
- Character workspace exposes training, equipment, recovery, combat, and persisted rules/combat history through MUI v9.
- Update checks distinguish a newer source commit from a validated installer build. Downloads and installation remain manual.

### Notes
- This is a development build, not a stable release.
- The app version is v0.2.0.0; no release tag is created by this change.
- M1 requires local Windows installation and user acceptance after the final main-branch build is available.

## v0.1.0.0 — M0 Foundation

### Added
- Next.js, React, and MUI v9 application foundation.
- Local SQLite/Drizzle persistence and health endpoint.
- Read-only GitHub main update notifications.
- Windows installer and bundled local Node.js launcher.
- CI coverage for quality checks, tests, E2E, Windows packaging, and installer smoke testing.

### Notes
- This was the initial development baseline; it was not a stable release.
