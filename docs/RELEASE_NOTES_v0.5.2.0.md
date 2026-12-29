# Atom v0.5.2.0 — RIME Free-text NPC Dialogue

**Channel:** Development  
**Package version:** 0.5.2  
**Application version:** v0.5.2.0  
**Base:** v0.5.1.0

## NPC conversation

- Added deterministic RIME free-text NPC conversation using Unicode-aware normalization, curated English, pinyin and Simplified Chinese patterns, contextual topic resolution and authored dialogue graphs.
- Conversation history persists per character and NPC in SQLite migration 0015. The MUI v9 player-world interface includes text input, recent history and suggested replies.
- NPC dialogue can resolve quest offers and follow-up acceptance against current character/NPC quest state.
- Quest and relationship effects use validated game transactions. Existing structured dialogue remains available.
- No external LLM, pretrained model, hosted inference or runtime network dependency is introduced.

## Compatibility

- Migration 0015 is additive and leaves existing character, world and quest records intact.
- The version remains on the development channel.
- No stable release tag is created. v1.0.0.0 remains gated on M6 acceptance.

## Verification

- Lint, strict TypeScript, unit and integration tests.
- SQLite migration and persistence tests.
- Next.js standalone production build.
- Playwright acceptance against Chromium, Firefox and WebKit.
- Windows installer, launch, persistence and uninstall acceptance.
- Public installer publication and source-version manifest verification on the main branch.
