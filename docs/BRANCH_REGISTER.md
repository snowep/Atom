# Atom — Branch Register

Last reconciled: 2026-12-28

GitHub's live branch list and branch-head SHAs are authoritative. This file records branch purpose, ancestry, and work status. Reconcile it at every task handoff.

## Active branches

| Branch | Purpose | Base commit | Status | PR |
|---|---|---|---|---|
| main | Default integration and release branch | M0 foundation fd3feb7086ab4da14963ed957102c978b154b725; M1 merge 5cad1febc35ee214e8b8d271dbc5673e8dd1ca6a | Active/default | PRs #1, #2, #4 and #5 merged |
| docs/atom-master-plan | Approved Atom master plan, M0–M6 roadmap, architecture decisions and version policy | main at 1afbeaa2717b51c389a971ecbd2dfc48de17e354 | Retained planning branch; not merged | None |
| chore/m0-foundation | M0 application, SQLite, update notifications, Windows installer and CI | docs/atom-master-plan at baf833b29e11c58bb6a0ca6a32eb989ca75ff266 | Merged into main through PR #1 on 2026-12-27 | [PR #1](https://github.com/snowep/Atom/pull/1) |
| fix/m0-hardening | M0 safety hardening: scoped uninstall, in-place upgrade replacement, upgrade save-preservation test, and pre-migration SQLite backups | main at fd3feb7086ab4da14963ed957102c978b154b725 | Merged into main through PR #2 on 2026-12-28; branch retained | [PR #2](https://github.com/snowep/Atom/pull/2) |
| feat/m1-character-rules-engine | M1 character records, DiceEngine, rules resolution, persistence, progression, combat and equipment | main baseline fd3feb7086ab4da14963ed957102c978b154b725; synced with hardening and docs reconciliation | Merged into main through PR #5 on 2026-12-28; branch retained | [PR #5](https://github.com/snowep/Atom/pull/5) |
| feat/client-installer-updater | Direct public Windows installer download, exact-main manifest validation, SHA-256 verification, launch, and Download & Update UI | main at 5cad1febc35ee214e8b8d271dbc5673e8dd1ca6a | Merged to main through PR #6 on 2026-12-28; branch retained | [PR #6](https://github.com/snowep/Atom/pull/6) |
| feat/pnpm-frozen-installs | Commit the pnpm lockfile and enforce frozen installs throughout Atom CI; pnpm 12.31.0 with hoisted node linker | main at ac3ce3f5517a176fd7c16614916282359477bb27 | Merged into main through PR #7 on 2026-12-28 as e07accc598bf49c1c6432071a01119533ec55659; branch retained | [PR #7](https://github.com/snowep/Atom/pull/7) |
| docs/reconcile-m0-hardening | M0 completion and branch-register documentation reconciliation | main at 01bcd66ece87026eafc6b0d8f63bf63da30d7a55 | Merged into main through PR #4 on 2026-12-28; branch retained | [PR #4](https://github.com/snowep/Atom/pull/4) |

## Version baseline

- Application version convention: vW.X.Y.Z.
- M0 baseline: v0.1.0.0 (validated Windows installer and local user acceptance).
- Current M1 development build: v0.2.1.0 (direct client installer updater merged to main as ac3ce3f5517a176fd7c16614916282359477bb27).
- No release tag has been created.
- First stable release target: v1.0.0.0 after M6 acceptance.
- Do not create a release tag during intermediate implementation work.

## Current integration state

- M0 foundation is merged into main by squash commit fd3feb7086ab4da14963ed957102c978b154b725.
- M0 data-safety hardening PR #2 was squash-merged to main as 01bcd66ece87026eafc6b0d8f63bf63da30d7a55 on 2026-12-28.
- M0 PR #1 is closed and merged. The original Windows installer smoke test passed and the user confirmed local installation.
- docs/atom-master-plan is retained as the approved planning baseline.
- fix/m0-hardening was created from main at fd3feb7086ab4da14963ed957102c978b154b725 and merged through PR #2 after the full CI gate passed.
- docs/reconcile-m0-hardening was merged through PR #4 as 3074364fad55c460027bb5d1fe7c96358434e373 on 2026-12-28.
- M1 PR #5 was squash-merged to main as 5cad1febc35ee214e8b8d271dbc5673e8dd1ca6a on 2026-12-28, including the v0.2.0.0 character/rules engine.
- The M1 feature branch is retained for history. The active updater branch feat/client-installer-updater is based on main 5cad1febc35ee214e8b8d271dbc5673e8dd1ca6a.
- The updater's generated installer-downloads branch is a CI-owned distribution branch, not a source-development branch. Main CI replaces it only after all required checks succeed.
- P0 #1 (pnpm lockfile and frozen CI installs) PR #7 was squash-merged to main as e07accc598bf49c1c6432071a01119533ec55659 on 2026-12-28. Its push and PR CI runs passed, including the Windows installer and persistence smoke test.
- The latest branch head must always be read from GitHub; SHAs recorded in prior task summaries are historical.

## Branch governance

1. Inspect GitHub's live branches, current head SHAs, open PRs and CI before changing repository state.
2. Create a purpose-specific branch from a verified base.
3. Update this register in the same task that creates or repurposes a branch.
4. Keep one clear active implementation branch per milestone unless parallel work is explicitly justified.
5. Do not force-push, delete unmerged work, or merge without verifying ancestry and CI.
6. Before merging, audit the complete diff, latest head, required checks, mergeability and target branch.
7. Squash-merge by default when the PR is approved and all required checks are green.
8. After merge, record the main merge commit and date; only then close/delete short-lived branches whose work is fully integrated.
9. Reconcile this register with GitHub at every handoff. GitHub is authoritative if this file is stale.

## M0 completion record

M0 was completed on 2026-12-27:
- Comprehensive CI passed on final PR head f625d155b6363254b6171ca26927a76d6677681e, including the required all-jobs gate.
- Windows installer passed clean-install, launch, loopback-only binding, SQLite persistence, restart and uninstall/data-preservation tests.
- The user confirmed that the installer worked on their local Windows machine.
- PR #1 was squash-merged to main as fd3feb7086ab4da14963ed957102c978b154b725.
- M0 follow-up hardening is complete: PR #2 passed the full CI gate and is merged to main.
