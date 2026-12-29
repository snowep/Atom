# Atom v0.5.3.0 — Audit Follow-ups

**Channel:** Development  
**Package version:** 0.5.3  
**Application version:** v0.5.3.0  
**Base:** v0.5.2.0

## Changes

- Added a server endpoint for authoritative character-derived statistics.
- Added recent dice-roll history backed by SQLite and a MUI history panel with a short result reveal animation.
- Added deterministic contested ability checks with advantage/disadvantage and tie handling.
- Wrapped unequip operations in a SQLite transaction.
- Added generated dice-parser round-trip cases and integration/browser coverage.
- Added standard GitHub issue templates for bug reports and feature requests.
- Updated README documentation to reflect the current v0.5.2.0 main build and the user-initiated installer flow.

## Compatibility

- No SQLite schema migration is required.
- Existing character, inventory, world, quest, and conversation saves remain unchanged.
- No runtime dependency was added.
- No external LLM, pretrained model, hosted inference, or network-dependent game logic is introduced.

## Verification

Full CI is required before merge: lint, strict TypeScript, unit and integration tests, production build, Chromium/Firefox/WebKit Playwright acceptance, Windows installer install/upgrade/persistence/uninstall, and the required CI gate. The public v0.5.3.0 installer may be published only by successful main CI after merge.
