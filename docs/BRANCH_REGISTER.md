# Atom — Branch Register

Last reconciled: 2026-12-28

GitHub's live branch list and branch-head SHAs are authoritative. This file records branch purpose, ancestry, and work status. Reconcile it at every task handoff.

## Active branches

| Branch | Purpose | Base commit | Status | PR |
|---|---|---|---|---|
| main | Default integration and release branch | M0 foundation fd3feb7086ab4da14963ed957102c978b154b725; hardening 01bcd66ece87026eafc6b0d8f63bf63da30d7a55; docs reconciliation 3074364fad55c460027bb5d1fe7c96358434e373 | Active/default | PRs #1, #2 and #4 merged |
| docs/atom-master-plan | Approved Atom master plan, M0–M6 roadmap, architecture decisions and version policy | main at 1afbeaa2717b51c389a971ecbd2dfc48de17e354 | Retained planning branch; not merged | None |
| chore/m0-foundation | M0 application, SQLite, update notifications, Windows installer and CI | docs/atom-master-plan at baf833b29e11c58bb6a0ca6a32eb989ca75ff266 | Merged into main through PR #1 on 2026-12-27 | [PR #1](https://github.com/snowep/Atom/pull/1) |
| fix/m0-hardening | M0 safety hardening: scoped uninstall, in-place upgrade replacement, upgrade save-preservation test, and pre-migration SQLite backups | main at fd3feb7086ab4da14963ed957102c978b154b725 | Merged into main through PR #2 on 2026-12-28; branch retained | [PR #2](https://github.com/snowep/Atom/pull/2) |
| feat/m1-character-rules-engine | M1 character records, DiceEngine, rules resolution, persistence, progression, combat and equipment | main baseline fd3feb7086ab4da14963ed957102c978b154b725; includes hardening 01bcd66ece87026eafc6b0d8f63bf63da30d7a55 and docs reconciliation 3074364fad55c460027bb5d1fe7c96358434e373 | Active; M1 implementation and acceptance verification in progress | [PR #5](https://github.com/snowep/Atom/pull/5) — draft M1 integration; [PR #3](https://github.com/snowep/Atom/pull/3) is the earlier M0 sync |
| docs/reconcile-m0-hardening | M0 completion and branch-register documentation reconciliation | main at 01bcd66ece87026eafc6b0d8f63bf63da30d7a55 | Merged into main through PR #4 on 2026-12-28; branch retained | [PR #4](https://github.com/snowep/Atom/pull/4) |

## Version baseline

- Application version convention: vW.X.Y.Z.
- M0 baseline: v0.1.0.0 (validated Windows installer and local user acceptance).
- Current M1 development build: v0.2.0.0 (versioned on feat/m1-character-rules-engine; final main-branch installer and local acceptance pending).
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
- M1 remains active on feat/m1-character-rules-engine. It includes the merged M0 hardening through merge commit 4a73d12fcf055f03d4ea6151f3ba0735ebd396f3, with main commit 01bcd66ece87026eafc6b0d8f63bf63da30d7a55 as its second parent.
- The documentation reconciliation PR #4 is merged to main as 3074364fad55c460027bb5d1fe7c96358434e373 and is included in the M1 branch's latest main sync.
- The latest branch head must always be read from GitHub; SHAs recorded in prior task summaries are historical.
- M1 draft integration PR #5 targets main at `3074364fad55c460027bb5d1fe7c96358434e373`; it remains unmerged while M1 implementation and local acceptance continue.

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
