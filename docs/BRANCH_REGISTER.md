# Atom — Branch Register

Last reconciled: 2027-01-02 (main 1e88f981; PRs #45–#47 merged; PR #47 full CI passed all required gates including cross-browser Playwright, Windows installer lifecycle and Required M0; v0.5.3.1 remains published and unchanged)

GitHub's live branch list and branch-head SHAs are authoritative. This file records branch purpose, ancestry, and work status. Reconcile it at every task handoff.

## Active branches

| Branch | Purpose | Base commit | Status | PR |
|---|---|---|---|---|
| feat/world-event-retention | Archive world events and NPC memories after 30 in-game days; retain audit history in the existing archive table and fix manual archive worker | main @ `1e88f981c4064c066bbab5910259bfe52b932a55` | PR #48 open; prior head passed all required checks; rebased to current main and CI re-running | [PR #48](https://github.com/snowep/Atom/pull/48) |
| feat/quest-experience-rebalance | Replace copper-derived XP with explicit, tiered experience rewards for all 15 quests and display XP rewards in the player quest panel | main @ `c33983a6522ae5395134c3123e56454dd338788d` | PR #49 open; quality/database and production build passed; remaining CI pending; rebase pending | [PR #49](https://github.com/snowep/Atom/pull/49) |
| feat/consumable-item-use | Make medicinal salve usable for out-of-combat healing with a saved dice roll, atomic inventory/HP transaction and encounter lock | main @ `c33983a6522ae5395134c3123e56454dd338788d` | PR #50 open; lint naming fix pushed; full CI pending | [PR #50](https://github.com/snowep/Atom/pull/50) |
| feat/npc-production-and-goal-cycles | Add input-consuming NPC work recipes, blacksmith/fisher supply roles, river-fish gathering, existing-save backfill and deterministic goal cycling | main @ `c33983a6522ae5395134c3123e56454dd338788d` | Merged through PR #47 as `1e88f981c4064c066bbab5910259bfe52b932a55`; all required CI checks passed | [PR #47](https://github.com/snowep/Atom/pull/47) |
| fix/legacy-health-hit-die | Derive missing legacy health rows from the stored martial path when XP creates the row first | main @ `43945db8da2ea1179035b6e26e2e646cf4110208` | Merged through PR #46 as `c33983a6522ae5395134c3123e56454dd338788d`; all required PR checks passed; branch retained | [PR #46](https://github.com/snowep/Atom/pull/46) |
| docs/depth-of-play-roadmap | Reconcile current findings and sequence Depth of Play between M4 acceptance and M5; add DEC-011 SRD layering policy | main @ `61f04841cf32fa1786667cde4b677c54fed7e7fc` | Merged through PR #42 as `c934547225f2e8f8003a75a62a7df783a711e889`; PR CI #53062243658 passed; branch retained | [PR #42](https://github.com/snowep/Atom/pull/42) |
| docs/reconcile-depth-of-play-merge | Reconcile branch register after PR #42 merge | main @ `c934547225f2e8f8003a75a62a7df783a711e889` | Merged through PR #43 as `f9bc61a86f5b07e208e8b521784965f345bee829`; PR CI #53062908761 passed | [PR #43](https://github.com/snowep/Atom/pull/43) |
| fix/unsigned-installer-updates | Allow checksum-verified unsigned installer publication and in-app installation when no code-signing certificate is configured | main @ `097acb4646115b38dc34f81cc1057c25ae25a006` | Merged through PR #41 as `61f04841cf32fa1786667cde4b677c54fed7e7fc`; main CI #52951981203 passed; unsigned installer published and anonymously verified | [PR #41](https://github.com/snowep/Atom/pull/41) |
| hotfix/v0.5.3.1 | Prepare the v0.5.3.1 development patch version and reconcile M4.4/M4.5 release notes and project status | main @ `4187c5d198885a7bcd46af6a8fe2887f746c16b5` | Merged through PR #40 as `097acb4646115b38dc34f81cc1057c25ae25a006`; all PR checks passed; post-merge main CI passed | [PR #40](https://github.com/snowep/Atom/pull/40) |
| feat/m4-held-out-evaluation | M4.4 held-out NPC planner evaluation across eight additional profiles and 128 deterministic decisions; compare bounded route reachability with M4.1 adjacent-target baseline | main @ `57f8f029dbecb58922c83e76d4459471100dbd7e` | Merged through PR #38 as `dccc4d9de260b998af4d121e00134c8a09e10d83`; full PR CI passed; branch retained | [PR #38](https://github.com/snowep/Atom/pull/38) |
| feat/m4-living-world-economy-events | M4.5 NPC hunger/food decisions, profession-specific output, realistic local market stock, persistent world signals, rumor propagation, and activity-based faction changes | main @ `57f8f029dbecb58922c83e76d4459471100dbd7e` | Merged through PR #39 as `4187c5d198885a7bcd46af6a8fe2887f746c16b5`; full PR CI passed; branch retained | [PR #39](https://github.com/snowep/Atom/pull/39) |
| feat/m4-bounded-goal-planning | M4.3 deterministic bounded multi-hop NPC goal planning, per-hour replanning, authoritative next-hop execution, and multi-step simulation tests | main @ `94ec3070c69cd83b8b90c9acca832fd3a19efc7d` | Merged through PR #37 as `57f8f029dbecb58922c83e76d4459471100dbd7e`; branch retained | [PR #37](https://github.com/snowep/Atom/pull/37) |
| feat/m4-npc-memory-retrieval | M4.2 NPC-scoped episodic memory retrieval, relevance/recency ranking, dialogue grounding and NPC knowledge-boundary tests | main @ `f3ac89653af99f5adfee864caeb7aee0164e0a91` | Merged through PR #36 as `94ec3070c69cd83b8b90c9acca832fd3a19efc7d`; branch retained | [PR #36](https://github.com/snowep/Atom/pull/36) |
| feat/m4-utility-npc-planner | M4.1 deterministic utility-based NPC action planning, feasibility-aware choice, seeded tie-breaking, held-out behavior evaluation | main @ `e1cfe7683a360f111c6682ee25b6834642339dab` | Merged through PR #35 as `f3ac89653af99f5adfee864caeb7aee0164e0a91`; branch retained | [PR #35](https://github.com/snowep/Atom/pull/35) |
| fix/republish-v0.5.3.0-bootstrap-installer | Republish the existing v0.5.3.0 development installer for the current main commit so v0.5.0.0 clients can bootstrap to the current updater | main @ 04c9311870525d5b93a6702cae7e217b1c4079c5 | active | [PR #32](https://github.com/snowep/Atom/pull/32) |
| fix/installer-publish-trigger | Make installer signing/publication detection reliable for squash-merge push events by accepting an explicit commit-message marker | main @ b7deb9f0508f7ea989924413a1406aac9c1c7baa | active | PR pending |
| main | Default integration and release branch | Latest main at `1e88f981c4064c066bbab5910259bfe52b932a55` | Active/default; PRs #45, #46 and #47 merged; all required PR gates passed; public v0.5.3.1 installer unchanged | M0–M3 gameplay, security, updater, M4.1–M4.5 intelligence/living-world slices, gameplay exploit fixes, legacy Hit Die compatibility, NPC production supply chains and goal cycles integrated; M4 acceptance remains open |
| chore/audit-followups-v0.5.2 | Reconcile the historical v0.2.1 audit against current main; transactional unequip, derived-stat API, contested checks, dice roll history, issue templates, and docs; prepare v0.5.3.0 | main at `c9c537a2e161ed67d59b2219228700ae9b2bdc81` | Active; implementation and tests added; full PR CI pending | Pending |
| fix/updater-download-install | Save verified EXE visibly in Downloads, directly launch installer, report diagnostics and harden request validation | main at `5dc8b003111bad59aebf1234c1145e62ccb21cff` | Merged into main through PR #11 as `d8d5913bd594830222b0977d570b9efa252257de`; branch retained | [PR #11](https://github.com/snowep/Atom/pull/11) |
| feat/m2-living-world | M2 persistent world clock, deterministic NPC simulation, locations, relationships, memory, factions, resources, market and world events | main at `257a5e612b0450b26cdbeaebedd8878ef5328853` | Merged into main through PR #9 on 2026-12-28 as `462823ba622b632ebac0064a04705c5ac66021b2`; branch retained | [PR #9](https://github.com/snowep/Atom/pull/9) |
| docs/reconcile-m2-merge | Reconcile M2 completion, CI acceptance, version and installer records | main at `462823ba622b632ebac0064a04705c5ac66021b2` | Merged into main through PR #10 on 2026-12-28; branch retained (merge commit recorded on PR) | [PR #10](https://github.com/snowep/Atom/pull/10) |
| docs/atom-master-plan | Approved Atom master plan, M0–M6 roadmap, architecture decisions and version policy | main at 1afbeaa2717b51c389a971ecbd2dfc48de17e354 | Retained planning branch; not merged | None |
| chore/m0-foundation | M0 application, SQLite, update notifications, Windows installer and CI | docs/atom-master-plan at baf833b29e11c58bb6a0ca6a32eb989ca75ff266 | Merged into main through PR #1 on 2026-12-27 | [PR #1](https://github.com/snowep/Atom/pull/1) |
| fix/m0-hardening | M0 safety hardening: scoped uninstall, in-place upgrade replacement, upgrade save-preservation test, and pre-migration SQLite backups | main at fd3feb7086ab4da14963ed957102c978b154b725 | Merged into main through PR #2 on 2026-12-28; branch retained | [PR #2](https://github.com/snowep/Atom/pull/2) |
| feat/m1-character-rules-engine | M1 character records, DiceEngine, rules resolution, persistence, progression, combat and equipment | main baseline fd3feb7086ab4da14963ed957102c978b154b725; synced with hardening and docs reconciliation | Merged into main through PR #5 on 2026-12-28; branch retained | [PR #5](https://github.com/snowep/Atom/pull/5) |
| feat/client-installer-updater | Direct public Windows installer download, exact-main manifest validation, SHA-256 verification, launch, and Download & Update UI | main at 5cad1febc35ee214e8b8d271dbc5673e8dd1ca6a | Merged to main through PR #6 on 2026-12-28; branch retained | [PR #6](https://github.com/snowep/Atom/pull/6) |
| feat/pnpm-frozen-installs | Commit the pnpm lockfile and enforce frozen installs throughout Atom CI; pnpm 12.31.0 with hoisted node linker | main at ac3ce3f5517a176fd7c16614916282359477bb27 | Merged into main through PR #7 on 2026-12-28 as e07accc598bf49c1c6432071a01119533ec55659; branch retained | [PR #7](https://github.com/snowep/Atom/pull/7) |
| docs/reconcile-m0-hardening | M0 completion and branch-register documentation reconciliation | main at 01bcd66ece87026eafc6b0d8f63bf63da30d7a55 | Merged into main through PR #4 on 2026-12-28; branch retained | [PR #4](https://github.com/snowep/Atom/pull/4) |
| docs/reconcile-pnpm-merge | Reconcile branch register and version policy after frozen pnpm install merge | main at `e07accc598bf49c1c6432071a01119533ec55659` | Merged into main through PR #8 on 2026-12-28 as `257a5e612b0450b26cdbeaebedd8878ef5328853`; branch retained | [PR #8](https://github.com/snowep/Atom/pull/8) |
| refactor/pre-m3-critical-cleanup | Complete critical pre-M3 code organization and repository setup improvements | main at `d8d5913bd594830222b0977d570b9efa252257de` | Merged into main through PR #12 as `91837d703b5a152742d34c4d278aed6249900410`; branch retained | [PR #12](https://github.com/snowep/Atom/pull/12) |
| feat/m3-first-playable | Implement M3.1 first playable exploration and quest loop | main at `91837d703b5a152742d34c4d278aed6249900410` | Merged into main through PR #13 as `d7de4b3b23ed5468b4aeec21c853eb715e27d43a`; branch retained | [PR #13](https://github.com/snowep/Atom/pull/13) |
| feat/m3-persistent-combat | Implement M3.3 persistent turn-based encounters, initiative, player/enemy turns, damage, encounter history and MUI combat panel | main at `d7de4b3b23ed5468b4aeec21c853eb715e27d43a` | Merged into main through PR #14 as `b44b7cad67ea0ef66d18faea68a396f1a6c792a8`; branch retained | [PR #14](https://github.com/snowep/Atom/pull/14) |
| feat/m3-economy-crafting | Implement M3.4 persistent local market buy/sell, dynamic stock/prices, versioned crafting recipes and economy UI | main at `b44b7cad67ea0ef66d18faea68a396f1a6c792a8` | Merged into main through PR #16 as `3f3a15c352cfcec79f9f882e7492a60f66c0e7bf`; branch retained | [PR #16](https://github.com/snowep/Atom/pull/16) |
| docs/reconcile-m3-economy-merge | Reconcile M3.4 completion, branch state, and changelog after PR #16 | main at `3f3a15c352cfcec79f9f882e7492a60f66c0e7bf` | Merged into main through PR #17 as `43cc968d88a2fbc34aae18ff7434dd229cc99ac1`; branch retained | [PR #17](https://github.com/snowep/Atom/pull/17) |
| feat/m3-quest-combat-integration | Complete M3.2 quest prerequisites/objectives/deadlines and M3.3 combat quest progress/condition durations | main at `3f3a15c352cfcec79f9f882e7492a60f66c0e7bf` | Merged through PR #18 as `0395c7d4ea6d76de0f23f2fb1c39d0d03561d359`; branch retained | [PR #18](https://github.com/snowep/Atom/pull/18) |
| feat/m3-first-playable-acceptance | Complete M3.5 Playwright vertical slice and Windows installer upgrade/save-preservation acceptance | main at `0395c7d4ea6d76de0f23f2fb1c39d0d03561d359` | Merged through PR #19 as `0ccd758433f3a4591d42f8d982decb1a4c8a9117`; branch retained | [PR #19](https://github.com/snowep/Atom/pull/19) |
| docs/reconcile-m3-acceptance | Reconcile M3.5 acceptance, roadmap, changelog, version policy, and branch ledger | main at `0ccd758433f3a4591d42f8d982decb1a4c8a9117` | Merged through PR #20 as `1c5804547b31134097f5cbea6286b19b776003a1`; branch retained | [PR #20](https://github.com/snowep/Atom/pull/20) |
| release/v0.4.0.0 | Prepare and validate the M3 first-playable development build, version metadata, release notes, and installer publication | main at `1c5804547b31134097f5cbea6286b19b776003a1` | Superseded by v0.5.0.0 release preparation | Pending |
| release/v0.5.0.0 | Major hardening increment and updater reliability validation | main at `658b29867dab38de6f5f2c2bc3b0ce7abbc048b1` | Merged through PR #25 as `9649fdac13aa2ca2a949992397bbe99bb259ceee`; main CI run 52466500308 and installer publication passed | [PR #25](https://github.com/snowep/Atom/pull/25) |
| feat/m3-content-depth | Expand recipes to 12, quests to 15, inline economic metadata on all 20 items, and add explicit Chromium/Firefox/WebKit smoke coverage; prepare v0.5.1.0 | main at `9649fdac13aa2ca2a949992397bbe99bb259ceee` | Merged through PR #26 as `0510654baf583ebf552b7d3428b116cae947828e`; post-merge CI #664 passed | [PR #26](https://github.com/snowep/Atom/pull/26) |
| feat/rime-dialogue-engine | Deterministic no-LLM RIME normalizer, JSON intent patterns, contextual quest resolution, authored NPC graphs, persisted conversation turns, free-text API/UI and SQLite migration 0015 | main at `0510654baf583ebf552b7d3428b116cae947828e`; merge-preserving sync commit `e74bf7e524541c096c6657f48f9fed5d6d35f1de` | Merged through PR #27 as `ca95207b535bf9c2f5b0ac582a1d8cf8aff8e591`; PR CI #680 passed; branch retained | [PR #27](https://github.com/snowep/Atom/pull/27) |

## Version baseline

- Application version convention: vW.X.Y.Z.
- M0 baseline: v0.1.0.0 (validated Windows installer and local user acceptance).
- M1 baseline: v0.2.0.0.
- Updater improvement: v0.2.1.0.
- M2 baseline: v0.3.0.0 (merged development build; not a stable release). 
- Updater reliability fix: v0.3.0.1 (development patch; merged and published through PR #11).
- Critical pre-M3 cleanup merged through PR #12 as `91837d703b5a152742d34c4d278aed6249900410`; application version remains v0.3.0.1 because this was a non-feature refactor.
- M3 development build: v0.4.0.0.
- Major hardening development build: v0.5.0.0; merged and published with post-merge CI run 52466500308 successful.
- M3 content-depth minor development build: v0.5.1.0; PR #26 merged as `0510654baf583ebf552b7d3428b116cae947828e`; post-merge main CI run #664 passed all required jobs, including public installer publication.
- RIME free-text NPC dialogue is an M3 gameplay extension released as v0.5.2.0 through PR #27, merged as `ca95207b535bf9c2f5b0ac582a1d8cf8aff8e591`. PR CI #680 and post-merge main CI #682 passed; the public installer manifest source commit matches main and its SHA-256/size passed anonymous verification.
- The public installer for v0.3.0.0 is published and verified; manifest source commit is `462823ba622b632ebac0064a04705c5ac66021b2`, SHA-256 `b3c427414eaf711b0f217de31e378aa693fd82741cde200fc10f1001891ca91c`, size 51,739,532 bytes.
- First stable release target: v1.0.0.0 after M6 acceptance.

## Current integration state

- Latest main: `1e88f981c4064c066bbab5910259bfe52b932a55` (PR #47 NPC production and goal-cycle merge; full PR CI passed all required jobs including Playwright, Windows installer lifecycle and Required M0).
- M0 foundation, M0 hardening, M1, direct updater, frozen pnpm installs, M2, updater reliability fix, critical pre-M3 cleanup, M3.1–M3.5 implementation/acceptance, and M4.1–M4.4 intelligence/evaluation are integrated into main.
- M2 was implemented on `feat/m2-living-world` from base `257a5e612b0450b26cdbeaebedd8878ef5328853`, reviewed and squash-merged through PR #9. Post-merge CI run `52253093171` completed successfully.
- Updater reliability PR #11 merged into main as `d8d5913bd594830222b0977d570b9efa252257de`; main CI run `52259604089` passed.
- Critical pre-M3 cleanup PR #12 merged into main as `91837d703b5a152742d34c4d278aed6249900410`; PR CI run `52265968346` passed all required gates.
- Quest lifecycle/combat integration PR #18 merged as `0395c7d4ea6d76de0f23f2fb1c39d0d03561d359`; PR CI run `52281963415` passed.
- M3.5 acceptance PR #19 merged as `0ccd758433f3a4591d42f8d982decb1a4c8a9117`; PR CI run `52284588714` passed all required feature gates.
- PR #24 merged as `658b29867dab38de6f5f2c2bc3b0ce7abbc048b1`; PR CI run `52417829407` passed all required jobs.
- PR #26 `feat/m3-content-depth` merged as `0510654baf583ebf552b7d3428b116cae947828e`; post-merge run #664 passed all required gates.
- PR #27 `feat/rime-dialogue-engine` merged as `ca95207b535bf9c2f5b0ac582a1d8cf8aff8e591`; final v0.5.2.0 PR CI #680 and post-merge main CI #682 passed all required gates.
- PR #25 merged as `9649fdac13aa2ca2a949992397bbe99bb259ceee`; PR CI and post-merge main CI run `52466500308` passed, including public v0.5.0.0 installer publication and anonymous integrity verification.
- PR #45 `fix(gameplay): close combat, rest and training exploits` merged into main as `43945db8da2ea1179035b6e26e2e646cf4110208`; PR CI #1141 and post-merge main CI #1147 passed all required gates, including Windows installer lifecycle, Playwright cross-browser tests and the Required M0 gate.
- PR #46 `fix(experience): preserve martial-path Hit Die for legacy saves` merged into main as `c33983a6522ae5395134c3123e56454dd338788d`; PR CI #1149 passed all required jobs including the Required M0 gate.
- PR #47 `feat(world): add NPC production inputs and recurring goals` merged into main as `1e88f981c4064c066bbab5910259bfe52b932a55`; all required checks passed including Playwright, Windows installer lifecycle and the Required M0 gate.
- installer-downloads is generated by CI after successful main-branch builds and is not a source-development branch.
- docs/atom-master-plan is retained as the approved planning baseline.

## Branch governance

1. Inspect GitHub's live branches and PRs before repository changes.
2. Create a purpose-specific branch from the latest verified main and record its exact base SHA.
3. Track the branch and its purpose here.
4. Review the entire diff, latest head, required checks and mergeability before merging.
5. Squash-merge only when all required checks are green.
6. Verify the resulting main commit and update this register after merge.
7. Do not delete unmerged work without explicit authorization.

## M0 and M1 completion record

- M0 foundation PR #1 and hardening PR #2 are merged.
- M0 Windows installer, loopback, persistence and uninstall tests passed; user confirmed local installation.
- M1 PR #5 merged to main as 5cad1febc35ee214e8b8d271dbc5673e8dd1ca6a.
- M0, M1, updater and frozen-lockfile changes have passed the repository's CI history.
- M2 PR #9 is merged as `462823ba622b632ebac0064a04705c5ac66021b2`; main CI run `52253093171` passed all required build, browser, database, installer and public-publication jobs.
