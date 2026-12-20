# Jianghu Player Changelog

This file records changes visible to players. Every published app version must have an entry.
Write release notes in plain language: what changed, where players can find it, and what they can now do.
Do not list commit hashes or internal implementation details here.

## [0.1.1] - 2026-12-20

### Player experience
- **Readable version number:** The game now displays a simple version such as v0.1.1 instead of exposing a source-control commit hash. Players can identify which build they are running.
- **Explained updates:** The update dialog now groups changes by category and explains their practical effect, so players can decide whether to install an update without interpreting developer commit messages.
- **Safer update review:** An update is blocked when its version has not been increased or its player-facing release notes are missing. This prevents undocumented changes from being presented as a finished player update.

### Gameplay and saves
- **No gameplay or save changes:** This release changes version identification and update communication only. Existing characters and saves are unaffected.
