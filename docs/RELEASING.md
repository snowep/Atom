# Atom release process

Atom releases are published only after the main-branch CI workflow succeeds.

## Release requirements

1. Update `package.json` to the intended semantic version.
2. Add a matching player-facing entry at the top of `CHANGELOG.md`.
3. Keep the lockfile synchronized with the package manifest.
4. Merge only after static/unit checks, all four Playwright shards and the production build pass.

## Automated publication

The `Publish release` workflow listens for successful `CI` runs on `main`. It checks out the exact commit that passed CI, reads the package version, extracts that version's changelog section, and creates the matching `vX.Y.Z` GitHub Release. The release tag points to the tested commit.

If the changelog entry is missing, publication fails rather than creating an undocumented release. If the release already exists, the workflow exits without duplicating it.

## Rules

- Do not bump the version for individual feature PRs.
- Do not publish a version before its release gates pass.
- Keep changelog text player-facing; implementation details belong in PR descriptions.
