# Optional AI Brain Architecture

Status: experimental integration plan. The deterministic Atom engine remains authoritative and fully playable without a provider.

## Product boundary

The AI Brain is an optional dialogue and language-understanding adapter. It is not the Game Master, world simulator, quest engine, combat engine, NPC scheduler, or save authority.

The feature flag defaults to off. Provider failure, malformed output, timeouts, rate limits, or missing credentials must fall back to deterministic dialogue without blocking gameplay.

## Inspiration and design references

- Corvus Story Core: provider-neutral OpenAI-compatible endpoints, character cards, isolated game data, rolling summaries and configurable context budgets.
- chasm: explicit separation between game bridge and AI backend, witness-based NPC memory, per-character journals and inspectable prompt/request traces.
- OpenGameAgent: game-owned authority, structured agent loop, durable memory, permissioned actions and deterministic model fixtures.
- RAG-Driven-NPC-Narrative-Engine: retrieval + short-term dialogue + append-only event history + structured model output validated by a deterministic reducer.

These are architectural references, not dependencies to copy wholesale. Atom should keep its existing Next.js, React, MUI v9 and SQLite architecture.

## Request pipeline

1. Resolve the addressed NPC from the current Atom interaction; never let the model choose an arbitrary NPC.
2. Build a read-only context snapshot from the canonical save and world projection.
3. Retrieve only facts the NPC could know: direct witnesses, disclosed facts, faction/occupation knowledge, rumors heard, and prior player conversations.
4. Assemble a bounded prompt from the NPC identity card, voice/style, goals, knowledge boundaries, current scene, relevant event memories and recent dialogue.
5. Call the configured provider through a server-side adapter with timeout, token budget and cancellation.
6. Parse a strict response schema: spoken text, optional emotion/tone, referenced fact IDs, and optional clarification request.
7. Validate length, schema, fact references, identity boundaries and content safety. Reject unsupported claims rather than accepting model-invented facts.
8. Persist the dialogue turn and memory candidates through Atom-owned services. The model never writes to the save.
9. If any step fails, use the existing deterministic NPC dialogue path.

## Memory model

Memory must live in Atom's persistence, not in provider chat history.

- Working memory: recent turns in the active conversation.
- Episodic memory: append-only events personally witnessed or directly experienced by the NPC.
- Semantic memory: durable facts with source event, confidence, disclosure status and knowledge scope.
- Relationship memory: promises, favors, betrayals, threats and player reputation, sourced from canonical game events.
- Summary memory: compact rolling chapter summaries that reference source event IDs. Summaries are rebuildable and never replace the event log.

Retrieval should be NPC-scoped and relevance-ranked, with hard filters for witness/disclosure/knowledge permissions before semantic ranking. A memory cannot become true merely because a model repeated it.

## World context

Provide a versioned, read-only DTO containing:
- current game day/time, location and scene description;
- addressed NPC public identity and private persona fields permitted for that NPC;
- NPC location, schedule state, occupation, faction and disposition;
- player-visible character facts and relationship values;
- relevant quests, rumors, items and world events;
- retrieved NPC memories with source IDs and knowledge scope;
- explicit unknowns and forbidden assumptions.

Do not send the full save file or secrets to the provider. Context depth settings control retrieval budgets, not truth permissions.

## Authority and action policy

The model may return dialogue text and a clarification intent. It may not return executable game actions. Any future action proposal must use a narrow allowlisted intent contract and pass through existing Atom command handlers, D20 checks, affordability, range, action-economy and quest preconditions. The first release should be dialogue-only.

## Provider adapter

- OpenAI-compatible Chat Completions endpoint initially.
- Provider URL, model, API key, temperature and token budget are user-configurable.
- API key is never committed, logged, included in saves, or stored in persistent local storage. The current local prototype keeps it in browser session storage and sends it only to Atom's local server route for provider calls. This remains unsuitable for shared or untrusted browser sessions; an OS credential store is the preferred desktop-grade follow-up.
- Use explicit timeouts, bounded response sizes, retry only safe transient failures, and redact authorization headers and request secrets from diagnostics.
- No provider-specific SDK required for the initial adapter.

## Observability and acceptance

Record provider/model, latency, token usage when available, validation outcome, fallback reason and prompt/context version. Do not log API keys or unnecessary personal data.

Acceptance tests should cover:
- feature disabled and provider unavailable;
- timeout, 401/403, 429, 5xx and malformed JSON;
- wrong NPC identity, unsupported secret, fabricated location/item/quest;
- stale or contradicted memory;
- prompt injection in player input, NPC dialogue and retrieved lore;
- save/load and memory rebuild;
- provider switch without memory loss;
- deterministic fallback preserving exactly the same game-state invariants.

## Current implementation scope

The current slice provides an optional provider configuration screen, a connection test, and a dialogue-only generation route. NPC identity is passed to the provider using the player-visible name and occupation only; undiscovered canonical identity fields are excluded from the model context. The existing deterministic dialogue resolver still selects the topic, performs skill checks and applies all game effects before any model call. The model receives the authored reply as its factual anchor and may only return a JSON dialogue string; malformed output, timeouts and provider failures fall back to the authored response. API keys are held in browser session storage, not persistent local storage. NPC memory is stored in a dedicated append-only SQLite table. Each NPC receives only their own personally witnessed conversation events. Relationship deltas are recorded from Atom's deterministic resolution. Explicit player commitments are captured as open promises; the model cannot mark them kept or broken. The memory context builder excludes non-witnessed scopes and supplies explicit knowledge-boundary rules to the dialogue prompt. Memory persists independently of provider selection and remains available when the AI Brain is disabled. Broader world-event witness attribution, semantic fact extraction with provenance, promise completion from canonical quest/action events, rolling summaries and OS credential storage remain follow-up work. Do not describe the brain as complete until those are implemented and tested.
