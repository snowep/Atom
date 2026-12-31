# Atom — Branch and Version Policy

**Status:** Active project governance  
**Repository:** snowep/Atom  
**Default/integration branch:** main  
**Policy owner:** Atom project maintainer (ChatGPT-managed Git workflow at the user's direction)

This policy exists so branches, commits, merges, application versions, and releases are always traceable. The maintained branch list is in docs/BRANCH_REGISTER.md.

## 1. Branch ownership and source of truth

The Atom maintainer is responsible for tracking and managing all project branches and versioning. At the start and end of every GitHub task, inspect the live repository state rather than assuming a remembered branch head is current.

Before changing repository content:

1. Inspect default branch, branch list, latest main SHA, open PRs, and relevant CI state.
2. Identify the active task and choose one purpose-specific branch.
3. Create the branch from the latest verified main unless explicitly continuing an existing branch.
4. Record the branch, purpose, base SHA, and status in docs/BRANCH_REGISTER.md.
5. Keep the task within scope and commit complete, reviewable changes.
6. Verify the resulting branch head and changed files after writes.

Do not create duplicate, unnecessary, or abandoned branches. Do not forget an existing active branch. Do not assume a branch has been merged or deleted without checking GitHub.

## 2. Branch names

Use these prefixes:

| Prefix | Purpose |
|---|---|
| docs/ | Documentation, research, decisions, plans |
| feat/ | New gameplay or application capabilities |
| fix/ | Bug fixes |
| refactor/ | Structural changes without intended behavior changes |
| chore/ | Build, tooling, dependency, repository maintenance |
| test/ | Test infrastructure or coverage-only work |
| release/ | Release preparation for a specific version |
| hotfix/ | Urgent correction to a released version |

Use concise, specific kebab-case names, for example:

- docs/atom-master-plan
- feat/dice-engine
- feat/character-creation
- fix/npc-memory-persistence
- chore/windows-installer
- release/v1.0.0.0

A branch has one clear primary purpose. Avoid bundling unrelated implementation tasks.

## 3. Main branch rules

- main is the default integration branch and the source for new work.
- Do not push ordinary feature, fix, or documentation work directly to main.
- The only direct main-branch commit permitted at repository bootstrap was the minimal initial commit required because the GitHub repository was empty and GitHub would not create a branch without an existing commit.
- All normal work is performed on a purpose-specific branch and integrated after verification.
- Do not force-push main.
- Do not rewrite published release history or move an existing release tag.

## 4. Merge policy

Before merging any branch:

1. Fetch/check the latest main head.
2. Confirm the branch's base and compare the complete diff against main.
3. Review every changed file for scope, correctness, and unintended changes.
4. Run the relevant tests and the complete required CI suite for the affected milestone.
5. Confirm the PR is mergeable and all required checks are green.
6. Re-check the branch head immediately before merge; if it changed, repeat the relevant audit and checks.
7. Merge using squash merge by default so a scoped task has one integration commit.
8. Verify main's resulting commit and confirm the intended changes are present.
9. Update the branch register and task/project tracking.
10. Delete a short-lived branch only after successful merge and verification. Keep release branches or other explicitly maintained branches as needed.

Never merge a failing, stale, unreviewed, or unexpectedly changed branch merely to keep work moving. Do not delete an unmerged branch without explicit user authorization.

## 5. Version format

Atom uses exactly four numeric components:

**vW.X.Y.Z**

| Component | Meaning | Increment rule |
|---|---|---|
| W | Full release | Increment for a new full/stable release; reset X, Y, Z to 0 |
| X | Major feature | Increment for a major feature milestone; reset Y, Z to 0 |
| Y | Minor improvement | Increment for smaller improvements; reset Z to 0 |
| Z | Patch/hotfix | Increment for bug fixes, hotfixes, and other changes not fitting a higher category |

Examples:

- v0.1.0.0 — first internally distributed development baseline, once M0 produces a validated installer.
- v0.2.0.0 — a subsequent major development feature increment.
- v0.2.1.0 — a minor improvement within that feature line.
- v0.2.1.1 — a patch/hotfix.
- v1.0.0.0 — first full/stable release, only after M6 release acceptance is met.

These are examples and future milestones, not existing releases. At the planning baseline, no application package, release, or version tag exists. Do not describe v0.1.0.0 as released until a validated installer/package has actually been built and tagged.

### Version bump discipline

- Decide the version impact before implementation/merge.
- Every application release/build must record its version and exact source commit SHA.
- Update the version manifest, changelog, package metadata, installer metadata, and release notes consistently when a version is created. The root `package.json` uses npm's standard three-component version (the W.X.Y portion); the full four-component Atom application/installer version, including Z patch releases, is authoritative in `atom-version.json` and is injected into installer metadata during the build. Do not force the four-component Atom version into npm's three-component package version.
- Do not increment application version for documentation-only commits unless they are intentionally included in a newly published application build.
- Never reuse an already published version number.
- The public installer publisher runs when `atom-version.json` is added or modified on `main`, through an explicit workflow dispatch, or when the merge commit message contains `[publish-installer]`. The explicit marker is required for a deliberate publication retry after a squash merge if GitHub's push event does not expose the changed-file list. Code signing is optional: with a configured certificate CI publishes the signed artifact; without one it publishes the tested unsigned artifact. Both paths require all core CI checks and anonymous SHA-256/size/source-commit verification. Documentation-only and other non-versioned pushes must not republish an existing application version.
- **Publication retry:** If an application version is present on `main` but its versioned installer was never published, increment the optional `publicationRevision` field in `atom-version.json` or use a deliberate `[publish-installer]` commit marker / workflow dispatch to retrigger publication without changing the application version. Do not use this field or marker to overwrite an already published version except for an explicitly requested publication retry.
- Tags use the exact vW.X.Y.Z form and point to the verified release commit.
- The first stable full release is v1.0.0.0 only when M6 acceptance criteria pass.

## 6. Changelog and release traceability

Maintain a root CHANGELOG.md from the point application implementation begins. Group changes by version and distinguish Added, Changed, Fixed, and Security where applicable.

Every installer/build manifest must identify:

- application version;
- source commit SHA;
- branch/channel used to produce it;
- build date;
- runtime version;
- database schema/migration compatibility.

Release notes must state notable player-facing changes and any save/data compatibility considerations.

## 7. Branch register maintenance

docs/BRANCH_REGISTER.md is the repository's human-readable branch ledger.

Update it whenever a branch is created, repurposed, merged, closed, or deleted. The register must track:

- branch name;
- purpose;
- base branch/base SHA;
- current status (active, merged, closed, abandoned);
- PR number/link where one exists;
- resulting merge commit or closure reason.

The live GitHub branch list remains authoritative for whether a branch exists. The register is the change-history ledger and must be reconciled against GitHub at every project handoff.

## 8. Task and milestone tracking

Use the Atom GitHub Projects board as the central feature tracker when available: https://github.com/snowep/Atom/projects

Keep milestone, scope, status, blockers, branch/PR links, and acceptance evidence aligned with the board. If the board is unavailable or not yet configured, use repository issues and the M0–M6 roadmap in docs/MASTER_PLAN.md; do not silently create a competing task tracker.

## 9. Current baseline

- `main` is the integration branch. The verified main baseline is `9649fdac13aa2ca2a949992397bbe99bb259ceee`.
- v0.5.0.0 is merged and published as a development build. Post-merge CI run #649 (`52466500308`) passed quality/security/database tests, standalone build, cross-browser E2E, Windows installer tests, public installer publication and the required M0 gate.
- The public v0.5.0.0 installer is published on `installer-downloads`; its manifest source commit matches `9649fdac13aa2ca2a949992397bbe99bb259ceee`. The release remains on the development channel.
- The content-depth task branch `feat/m3-content-depth` is based on main at `9649fdac13aa2ca2a949992397bbe99bb259ceee` and prepares v0.5.1.0: recipe/quest catalog expansion, first-class equipment economic metadata and explicit cross-browser smoke coverage. PR #26 is open, unmerged, and its latest required PR CI passed.
- The stacked RIME branch `feat/rime-dialogue-engine` is based on PR #26 head `257f10c74ed323f75f57420d0261d500850a259e`; it adds deterministic no-LLM free-text NPC dialogue and migration 0015. Merge it only after PR #26 is integrated, with CI rerun against the updated main base.
- M0 foundation and hardening, M1 character/rules engine, M2 living world and M3 first-playable systems are integrated into main.
- M3 first-playable acceptance is documented in `docs/M3_ACCEPTANCE.md`; the approved roadmap remains in `docs/MASTER_PLAN.md`.
- The direct client updater is integrated and its public installer path is CI-published from the `installer-downloads` branch. That branch is generated by CI and is not a source-development branch.
- No stable release tag exists. The first stable release remains v1.0.0.0, gated on M6 acceptance.

At the end of each work session, report the active branch, base/head commit, files changed, CI/test state, merge status, and application version/release status. Do not claim a merge, passing test, release, or clean branch that has not been verified on GitHub.
