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
- Update the version manifest, changelog, package metadata, installer metadata, and release notes consistently when a version is created.
- Do not increment application version for documentation-only commits unless they are intentionally included in a newly published application build.
- Never reuse an already published version number.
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

- `main` is the integration branch.
- `v0.5.0.0` is the major hardening development increment under review in PR #25; it is not the current main build or a stable release until the PR and post-merge installer publication gates pass.
- M3 gameplay and first-playable acceptance are integrated through PR #19 as `0ccd758433f3a4591d42f8d982decb1a4c8a9117`; documentation reconciliation PR #20 merged as `1c5804547b31134097f5cbea6286b19b776003a1`. PR CI run `52284588714` and post-merge main CI run `52290613415` both passed all required gates, including installer publication.
- The approved project plan remains in `docs/MASTER_PLAN.md` and the retained `docs/atom-master-plan` branch.
- M0 foundation and hardening are merged into main.
- M1 character and rules engine is merged into main as PR #5, commit `5cad1febc35ee214e8b8d271dbc5673e8dd1ca6a`.
- M2 living world is merged into main as PR #9, commit `462823ba622b632ebac0064a04705c5ac66021b2`.
- M0 baseline: `v0.1.0.0`; M1 baseline: `v0.2.0.0`; direct client updater improvement: `v0.2.1.0`; M2 baseline: `v0.3.0.0`; M3 first-playable development build: `v0.4.0.0`.
- `v0.5.0.0` is being prepared on `release/v0.5.0.0`; PR #25 is open and validation is pending.
- `v0.3.0.0` is the M2 development build. The updater reliability fix `v0.3.0.1` was the prior updater-reliability development build. M3 implementation and acceptance are integrated through PR #19 as `0ccd758433f3a4591d42f8d982decb1a4c8a9117`; documentation reconciliation PR #20 merged as `1c5804547b31134097f5cbea6286b19b776003a1`; post-merge main CI run `52290613415` passed. The M3 development build `v0.4.0.0` is being prepared on `release/v0.4.0.0`. No stable release tag exists; the first stable release target remains `v1.0.0.0` after M6.
- The direct updater was merged from `feat/client-installer-updater` through PR #6, commit `ac3ce3f5517a176fd7c16614916282359477bb27`. The `installer-downloads` branch is generated by the main CI publisher and is not a source-development branch. Current public manifest source commit is `462823ba622b632ebac0064a04705c5ac66021b2`.
- v0.2.1.0's updater has been reported not to work reliably. v0.3.0.1 corrects the visible download path, installer process launch confirmation, and diagnostic messaging. Existing v0.2.1.0 installations require one manual bootstrap install of v0.3.0.1; subsequent updates can use the corrected in-client Download & Update action.

At the end of each work session, report the active branch, base/head commit, files changed, CI/test state, merge status, and application version/release status. Do not claim a merge, passing test, release, or clean branch that has not been verified on GitHub.
