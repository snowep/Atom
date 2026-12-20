# Northern Marches — Ashes of the Ninefold Gate

## Campaign placement

This is a new campaign in the existing Jianghu world, set in the Northern Marches. It does not replace or reset the Lower Jianghu, Eastern Wilds or Cloudstep Mountains storyline. Existing continuity references the Moon Shrine inscription, the Hollow Iron Mine, the Riverbend trade route and the Azure Mountain Sect.

## Campaign structure

- Bundle: `northern-marches-01`
- Title: **Ashes of the Ninefold Gate**
- Region: **The Northern Marches**
- Locations: Jade Gate City, White Ash Pass, Hollow Banner Fort, Black Snow Monastery and Blood Mirror Marsh.
- Chapters: 3
- Scenes currently authored: 9

### Chapters

1. **The City of Three Banners** — missing patrols, false imperial seals and first contact with rival expeditions.
2. **Oaths in the Snow** — the player group chooses Justice Alliance, Heavenly Demon or Neutral.
3. **The Gate Beneath the World** — rival groups converge on the buried meridian and determine its fate.

## Faction routes

- **Justice Alliance:** institutional support and lawful authority, balanced against public obligations and faction scrutiny.
- **Heavenly Demon:** forbidden knowledge and covert networks, balanced against orthodox hostility and loyalty demands.
- **Neutral:** flexible contracts and freedom of action, balanced against weaker protection and repeated trust-building.

Faction choice is a campaign allegiance, not a cosmetic label. It should gate faction-specific contacts, resources, scenes and consequences. Neutral characters should remain able to negotiate with both sides, but not receive every faction-exclusive benefit for free.

## Antagonist rules

- If at least one other active player party is registered as pursuing this campaign's central conflict, use **The Ninefold Regent** as the shared world-level antagonist. Rival parties can cooperate, race, bargain or fight over objectives.
- If no rival party exists, use **The Frost-Veiled Tyrant**, a distinct campaign antagonist with a self-contained conclusion.
- The resolver in `src/jianghu/northern-marches-bundle.ts` selects the mode from the active rival-party IDs.

## Multiplayer boundary

The content module and deterministic antagonist resolver are implemented and unit-tested. They do not create online parties, shared world persistence, matchmaking or cross-session boss health. Those require server-backed party membership and world-state services. Until those exist, the shared-world mode is a content contract and deterministic selection rule, not a live multiplayer feature.

## Continuity and future growth

The campaign records dependencies on the six existing story arcs without requiring every player to have completed them. Later integration should resolve imported world flags (e.g. shrine inscription discovered, mine stabilized/exploited, Riverbend restored) into optional dialogue and consequence variations. Players who have no prior save should receive a brief world-state recap and a canonical default state.

Future bundles should use the same data contract: stable bundle ID, region, chapters, scenes, faction routes, antagonist resolution, continuity imports and explicit multiplayer requirements.
