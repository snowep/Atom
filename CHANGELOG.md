# Changelog

All notable player-facing application changes will be recorded here.

## v0.2.0.0 — M1 Character and Rules Engine (development build)

### Added
- Persistent character creation and save/load with six adapted attributes and four Atom-original martial paths.
- DiceEngine with standard polyhedral dice, percentile d100, d3 conversion, safe expressions and auditable roll records.
- Ability checks, saving throws, attack rolls, damage and critical-hit resolution.
- XP progression, level-up health and Hit-Dice changes, and idempotent reward events.
- Health, healing, Short/Long Rest recovery, persistent conditions and rule/combat histories.
- Inventory and equipment persistence, Armor Class recalculation, weapon properties, grip, versatile damage, thrown/ranged distance and range penalties.
- SRD 5.2.1 rule traceability with case-level test references.
- Validated-main-build update notification that links to the CI installer artifact only after all required jobs pass.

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
