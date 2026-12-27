# Atom — Branch Register

This is the human-readable ledger of Atom branches. GitHub's live branch list is authoritative for branch existence and current head SHAs. Reconcile this register with GitHub at every task handoff.

Last reviewed: 2026-12-27

| Branch | Purpose | Base | Status | PR / merge |
|---|---|---|---|---|
| main | Default integration branch; repository bootstrap only at this baseline | Initial repository root | Active / default | No PR |
| docs/atom-master-plan | Approved master plan, branch/version governance, and decision baseline | main at 1afbeaa2717b51c389a971ecbd2dfc48de17e354 | Active | Planning branch; not merged |\n| chore/m0-foundation | M0 local-first application, CI, SQLite, update notification, and Windows installer | docs/atom-master-plan at baf833b29e11c58bb6a0ca6a32eb989ca75ff266 | Active | In progress; no PR yet |

## Current repository baseline

- Default branch: main
- Initial main commit: 1afbeaa2717b51c389a971ecbd2dfc48de17e354
- Initial main commit purpose: create the first repository commit because GitHub reported the repository was empty and branch creation required an existing commit.
- No application source code exists at this baseline.
- No application release, installer, or version tag exists.
- The planning branch remains unmerged and is the documented parent of the M0 implementation branch.\n- M0 implementation is active on chore/m0-foundation, based on baf833b29e11c58bb6a0ca6a32eb989ca75ff266.

## Maintenance rules

When a branch is created, add it here in the same task and record its base branch/base SHA and purpose.

When a branch is updated, keep its purpose and PR link/status current. The live GitHub branch head is authoritative; do not rely on a stale SHA written in this file.

After a branch is merged, record the resulting main commit and merge date, mark the branch merged, then delete the short-lived branch only after verifying the merge and confirming no further work depends on it.

When a branch is closed without merge, record why. Never remove an unmerged branch without explicit user authorization.

At every project handoff, compare this ledger with the live GitHub branch list and reconcile any discrepancy.
