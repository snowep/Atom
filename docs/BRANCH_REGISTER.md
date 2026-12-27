# Atom — Branch Register

Last reconciled: 2026-12-27

GitHub's live branch list and branch-head SHAs are authoritative. This file records branch purpose, ancestry, and work status. Reconcile it at every task handoff.

## Active branches

| Branch | Purpose | Base commit | Status | PR |
|---|---|---|---|---|
| main | Default integration and release branch; repository bootstrap only | Initial root commit 1afbeaa2717b51c389a971ecbd2dfc48de17e354 | Active/default | None |
| docs/atom-master-plan | Approved Atom master plan, M0–M6 roadmap, architecture decisions, branch/version policy | main at 1afbeaa2717b51c389a971ecbd2dfc48de17e354 | Planning branch; not merged | None |
| chore/m0-foundation | M0 implementation: Next.js/MUI v9, SQLite, update notification, Windows installer, CI and local acceptance | docs/atom-master-plan at baf833b29e11c58bb6a0ca6a32eb989ca75ff266 | Local acceptance confirmed; ready to merge | [PR #1](https://github.com/snowep/Atom/pull/1) |

## Version baseline

- Application version convention: vW.X.Y.Z.
- Current development baseline: v0.1.0.0.
- This is not a published release.
- First stable release target: v1.0.0.0 after M6 acceptance.
- Do not create or advance a release tag until the release criteria are met.

## Current integration state

- main remains the initial repository root; the documentation and M0 branches have not been merged.
- chore/m0-foundation is a descendant of docs/atom-master-plan.
- The M0 implementation must be proposed to main through a reviewed PR.
- Do not merge M0 until required CI passes and the user has completed the local Windows installer acceptance test.
- The latest branch head must always be read from GitHub; SHAs recorded in prior task summaries are historical, not authoritative.

## Branch governance

1. Inspect GitHub's live branches, current head SHAs, open PRs and CI before changing repository state.
2. Create a purpose-specific branch from a verified base.
3. Update this register in the same task that creates or repurposes a branch.
4. Keep one clear active implementation branch per milestone unless parallel work is explicitly justified.
5. Do not force-push, delete unmerged work, or merge without verifying ancestry and CI.
6. Before merging, audit the complete diff, latest head, required checks, mergeability and target branch.
7. Squash-merge by default when the PR is approved and all required gates pass.
8. After merge, record the main merge commit and date; only then close/delete short-lived branches whose work is fully integrated.
9. Reconcile this register with GitHub at every handoff. GitHub is authoritative if this file is stale.

## M0 completion rule

M0 is incomplete until:
- The comprehensive CI workflow passes on the final M0 head.
- The Windows installer builds and passes clean-install, launch, database persistence, restart and uninstall tests on CI.
- The user downloads and installs the artifact on their own Windows machine.
- The user confirms browser launch, localhost binding, SQLite persistence, update notification-only behavior, and save preservation after uninstall.
