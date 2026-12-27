# Atom — Branch Register

Last reconciled: 2026-12-28

GitHub's live branch list and branch-head SHAs are authoritative. This file records branch purpose, ancestry, and work status. Reconcile it at every task handoff.

## Active branches

| Branch | Purpose | Base commit | Status | PR |
|---|---|---|---|---|
| main | Default integration and release branch | M0 squash merge fd3feb7086ab4da14963ed957102c978b154b725 | Active/default | M0 PR #1 merged |
| docs/atom-master-plan | Approved Atom master plan, M0–M6 roadmap, architecture decisions and version policy | main at 1afbeaa2717b51c389a971ecbd2dfc48de17e354 | Retained planning branch; not merged | None |
| chore/m0-foundation | M0 application, SQLite, update notifications, Windows installer and CI | docs/atom-master-plan at baf833b29e11c58bb6a0ca6a32eb989ca75ff266 | Merged into main through PR #1 on 2026-12-27 | [PR #1](https://github.com/snowep/Atom/pull/1) |
| feat/m1-character-rules-engine | M1 character records, DiceEngine, rules resolution, persistence, progression, combat and equipment | main at fd3feb7086ab4da14963ed957102c978b154b725 | Active; M1 implementation and CI validation in progress; 60 commits ahead of main as of 4f5a0eff8e78c5a1d45372491712d3b228aaa329 | Not opened yet |

## Version baseline

- Application version convention: vW.X.Y.Z.
- Current development baseline: v0.1.0.0.
- M0 produced a validated local Windows installer; no release tag has been created.
- First stable release target: v1.0.0.0 after M6 acceptance.
- Do not create a release tag during intermediate implementation work.

## Current integration state

- M0 is merged into main by squash commit fd3feb7086ab4da14963ed957102c978b154b725.
- M0 PR #1 is closed and merged. The final M0 CI gate passed, the Windows installer smoke test passed, and the user confirmed local installation.
- docs/atom-master-plan is retained as the approved planning baseline.
- M1 implementation is active on feat/m1-character-rules-engine, based on the verified M0 main commit.
- Current M1 work includes character creation/save-load, point buy, DiceEngine audit history, D20 checks, progression and health/recovery, contextual condition rules, derived statistics, persistent inventory/equipment, armor/shield AC, and weapon attacks gated by owned/equipped weapons.
- Do not merge M1 until M1 acceptance criteria and full CI pass, and the user has had an opportunity to test the M1 application locally.
- The latest branch head must always be read from GitHub; SHAs recorded in prior task summaries are historical.
- M1 inventory/equipment implementation was committed and CI validation is in progress; M1 remains unmerged pending the remaining acceptance scope and local user playtest.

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

## M0 completion record

M0 was completed on 2026-12-27:
- Comprehensive CI passed on final PR head f625d155b6363254b6171ca26927a76d6677681e, including the required all-jobs gate.
- Windows installer passed clean-install, launch, loopback-only binding, SQLite persistence, restart and uninstall/data-preservation tests.
- The user confirmed that the installer worked on their local Windows machine.
- PR #1 was squash-merged to main as fd3feb7086ab4da14963ed957102c978b154b725.
