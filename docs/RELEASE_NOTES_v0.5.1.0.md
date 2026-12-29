# Atom v0.5.1.0 — M3 Content Depth and Item Economy

**Channel:** Development  
**Package version:** 0.5.1  
**Application version:** v0.5.1.0  
**Base:** v0.5.0.0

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
