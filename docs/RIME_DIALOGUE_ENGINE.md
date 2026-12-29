# RIME — Rule-based Intent Matching Engine

RIME provides free-text NPC conversation without an LLM, hosted model, pretrained model, or runtime network dependency. It is a deterministic rules pipeline: player language selects authored dialogue and validated game commands; it does not generate authoritative game facts.

## Processing pipeline

1. **Normalizer** (src/game/dialogue/normalizer.ts) lowercases and normalizes input, preserves Unicode/CJK letters, tokenizes, builds bigrams, detects questions/greetings/farewells/negation, and expands curated synonyms.
2. **Intent classifier** (src/game/dialogue/intents.ts, src/game/dialogue/data/intents.json) scores authored token, phrase, bigram and regular-expression patterns. The JSON catalogue is validated with Zod at module load. The classifier strips a leading greeting and re-classifies the remaining message, allowing one sentence to contain both a social ritual and a substantive request.
3. **Context resolver** (src/game/dialogue/context.ts) resolves explicit topic slots, recent NPC conversation topics, available/active quest state and named destinations against the current NPC/player context.
4. **Dialogue graph** (src/game/dialogue/graphs/, src/game/dialogue/nodes.ts) selects curated dialogue nodes whose conditions match. Variations use the existing seeded deterministic selection function.
5. **State mutator** (src/server/game/dialogue-service.ts) validates and applies effects in the same SQLite transaction that writes the conversation turn and world event.

The pure rules engine lives under src/game/dialogue/engine.ts. The API entry point is POST /api/player-world/dialogue; the existing choice-based interaction endpoint remains supported.

## Persistence and authority

The conversation_turns table records the character, NPC, raw player input, authored NPC response, selected node, intent, confidence, resolved topic and timestamp. The complete turn history is retained in SQLite. The context resolver reads the latest 12 turns for that character/NPC pair; the UI displays the latest 8 while the full record remains stored.

Quest acceptance delegates to the existing quest lifecycle transaction, including prerequisite and duplicate checks. Affinity/trust changes use the existing bounded relationship record. Item/currency effects validate against the catalog and player state. Dialogue cannot invent an item, bypass a quest prerequisite, grant arbitrary quest completion, or write state outside validated game services.

## Supported language and limits

The initial pattern catalogue includes curated English, common pinyin and selected Simplified Chinese phrases. Chinese input is matched against authored phrase patterns; there is no general-purpose Chinese word segmenter. Synonyms and patterns are intentionally finite and explainable. Unmatched input receives a fallback response that suggests supported topics. Expanding language coverage is a content-authoring task backed by regression examples, not a claim of open-ended semantic understanding.

RIME is designed for consistent local play, not to understand every possible phrasing. New patterns must include tests for positive matches, negation, ambiguity and collisions with existing intents.
