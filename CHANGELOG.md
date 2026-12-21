# Jianghu Player Changelog

This file records changes visible to players. Every published app version must have an entry.
Write release notes in plain language: what changed, where players can find it, and what they can now do.
Do not list commit hashes or internal implementation details here.

## [0.1.4] - 2026-12-21

### Character creation
- **Guided character creation:** Build your character through seven focused steps covering identity, background, martial path, calling, allegiance, attributes and final review.

### Updates
- **Local update controls:** Check for Updates and Install are available in Character Studio and communicate with the local updater.
- **Safer installs:** Local changes are preserved during updates; installs are blocked when local history has diverged or release versioning and notes are incomplete.

### Saves and compatibility
- **No save format changes:** Existing characters and saves remain compatible.

## [0.1.3] - 2026-12-21

### Gameplay
- **Complete Missing Herbalist story:** Follow Lin's trail from Willowbank through Whispering Bamboo Forest to Ruined Moon Shrine, make a rescue or treatment decision, and return to the village. Choices are available only at their required locations, and your decisions affect rewards, resources, relationships, and the village.

### Updates
- **Safer local update recovery:** The updater restores the exact local-work backup it created instead of risking a different, newer Git stash. If restoration conflicts, the backup is preserved for recovery.
- **More reliable update installation:** Updates are checked against the `main` release line and the exact version and changelog you reviewed are revalidated before installation. Duplicate update requests are rejected instead of being queued concurrently.

### Saves and compatibility
- **No save format changes:** Existing characters and saves remain compatible.

## [0.1.2] - 2026-12-21

### Updates
- **Clearer version reporting:** The game now reports its installed version from the package metadata and no longer displays an outdated hard-coded version if that metadata cannot be read.
- **More reliable update notes:** Release notes are matched against the exact semantic version, including consistently formatted headings and categories, so the update dialog does not silently miss valid notes.
- **Safer version comparison:** Version components are compared without numeric precision loss, preventing incorrect update decisions for large version values.

### Saves and compatibility
- **No save format changes:** Existing characters and saves remain compatible.

## [0.1.1] - 2026-12-20

### Player experience
- **Readable version number:** The game now displays a simple version such as v0.1.1 instead of exposing a source-control commit hash. Players can identify which build they are running.
- **Explained updates:** The update dialog now groups changes by category and explains their practical effect, so players can decide whether to install an update without interpreting developer commit messages.
- **Safer update review:** An update is blocked when its version has not been increased or its player-facing release notes are missing. This prevents undocumented changes from being presented as a finished player update.

### Gameplay and saves
- **No gameplay or save changes:** This release changes version identification and update communication only. Existing characters and saves are unaffected.
