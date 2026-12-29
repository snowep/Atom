# Atom v0.5.1.0 — M3 Content Depth, Item Economy and Free-text Dialogue

**Channel:** Development  
**Package version:** 0.5.1  
**Application version:** v0.5.1.0  
**Base:** v0.5.0.0


## NPC conversation

- Added deterministic RIME free-text NPC conversation using Unicode-aware normalization, curated intent patterns, contextual topic resolution and authored dialogue graphs.
- Conversation history persists per character and NPC in SQLite migration 0015; the MUI v9 player-world interface includes text input, recent history and suggested replies.
- Quest and relationship effects use validated game transactions. Existing structured dialogue remains available.
- No external LLM, model, hosted inference or runtime network dependency is introduced.

## Content expansion

- Crafting recipes increased from 4 to 12.
- Versioned quests increased from 5 to 15.
- New recipes cover dried herbs, travel rations, spear, shortbow, shield, chain shirt, ring mail and chain mail.
- New quests add mountain-ginseng, iron-sand, patrol equipment, sect armor and travel-provision objectives, with prerequisites and fixed rewards.

## Equipment metadata

All 20 equipment catalog entries now directly declare:
- Rarity: common, uncommon, rare, epic or legendary.
- Weight in kilograms.
- Base value in copper coins.

The legacy `ITEM_ECONOMICS` export remains available as a projection from the canonical item definitions.

## Browser acceptance

The app's Playwright setup already runs all E2E tests against Chromium, Firefox and WebKit, and CI installs all three engines. This version adds an explicit browser-matrix smoke test and a new quest lifecycle integration test.

## Compatibility

- No database migration is required for this catalog-only change.
- Existing inventory item IDs and persisted inventory rows are unchanged.
- The build remains local-first and on the development channel.
- No stable release tag is created. Stable v1.0.0.0 remains gated on M6 acceptance.

## RIME free-text dialogue extension

- Added deterministic, no-LLM free-text NPC interaction with the RIME pipeline.
- Added curated English, pinyin and selected Simplified Chinese patterns; unsupported phrasing returns an authored fallback.
- Added authored Li Xue quest dialogue plus data-driven quest offer/status/acceptance nodes for other quest-giving NPCs.
- Added persisted character/NPC conversation turns, API endpoint and MUI v9 text entry, history and suggested prompts.
- Added migration 0015. Existing saves are upgraded with the normal pre-migration backup path; the change is additive.
- No change to the v0.5.1.0 development version or release channel.
