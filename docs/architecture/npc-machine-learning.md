# Atom NPC Machine-Learning Architecture

## Purpose

Atom uses machine learning to improve NPC decision preferences, not to replace its authoritative simulation. There is no LLM in the NPC runtime. The world remains a deterministic TypeScript state machine; a policy receives an actor-local observation and the legal actions already generated for that actor, then returns scores for those actions.

## Runtime decision pipeline

1. **Build actor-local observation.** Include the actor's current needs, traits, role, explicit goals and only facts present in that actor's knowledge. Never pass the full world state or facts the actor has not discovered.
2. **Generate legal candidates.** Domain rules produce stable action IDs and normalized features. Examples include rest, forage, socialize, work, travel, attack, avoid and observe. Illegal or physically impossible actions must never enter the candidate set.
3. **Score preferences.** A shared policy scores the candidates. Its inputs are actor-conditioned, so the same policy can produce different rankings for different NPCs.
4. **Validate output.** Reject missing, non-finite, duplicate or unknown action scores. If model inference fails, use the deterministic utility policy.
5. **Apply effects.** The existing deterministic reducer validates the selected action again and owns all state changes: movement, inventory, resource stock, money, combat, injury, death, relationships and event order.
6. **Record decision provenance.** Persist or log actor ID, decision index, policy version, observation fingerprint, candidate IDs, scores and selected action. A policy cannot change the action's effect rules.

## Current implementation

- `npc-learning.ts` stores deterministic experience-derived trait evidence, knowledge provenance and learned behaviours.
- `living-world.ts` owns the persisted actor state, world clock and seeded simulation.
- `npc-policy.ts` defines the policy boundary, deterministic utility baseline and stable FNV-1a observation fingerprint. External scorers may rank only supplied legal candidates; invalid model output falls back wholesale to the baseline.
- `living-world.ts` persists the latest 512 policy decision traces in the world save. A trace records actor ID, decision cursor, policy version, local observation fingerprint, known fact IDs, goals, legal candidate IDs, ranking, selected action and fallback status. Older saves without traces restore with an empty trace list; malformed trace entries are discarded.
- The current runtime integration is the autonomous local-predator attack/avoid choice. The policy returns a preference only; the deterministic simulation still resolves probability, damage, injury, death and all event effects.
- `npc-policy.test.ts` covers deterministic ranking, actor-specific preferences, invalid model output, adapter failure, stable tie-breaking, candidate validation and observation fingerprint stability/sensitivity.
- `living-world.test.ts` verifies that the predator trace contains only the predator’s own memory facts, survives JSON save/restore, discards malformed provenance, and that scheduled NPC movement continues when the actor has no quest target or quest flags.

This is a constrained policy foundation, not a trained neural model. The policy boundary remains deliberately independent of world reducers; additional decision-path integrations follow only after their legal candidate generators and trace coverage are explicit.

## Local NPC dialogue intent network

Dialogue intent classification is a separate, bounded neural task; it does not share the living-world action policy.

- `npc-intent-network.ts` implements a small two-layer tanh MLP with softmax output and explicit batch backpropagation.
- Its fixed authored training corpus labels player utterances with the existing conversation intent IDs. Word, bigram and character-trigram features are deterministically hashed into a fixed input vector.
- The network is trained locally and deterministically when the module is loaded. It has no hosted endpoint, API key, model download or LLM dependency.
- `npc-reply-composer.ts` keeps explicit deterministic intent patterns as the first resolver. The neural model is used only when those patterns do not classify the message and its confidence exceeds the threshold.
- A neural prediction can select only an existing conversation intent. The composer still checks the current NPC's available conversation choices, knowledge, relationship and presence before resolving it.
- The response remains authored by the deterministic dialogue composer. The network does not generate prose, invent memories, reveal unknown facts or mutate the save.
- Unit tests cover training metadata, finite loss and paraphrased intent classification. Extend the corpus with reviewed examples and held-out utterance tests before lowering the confidence threshold or changing it to the primary resolver.

The current dialogue model is a compact intent classifier, not a generative conversational model. It replaces neither authored dialogue nor the world-state authority layer.

## Training roadmap

### Stage A — deterministic baseline and trace schema
Use the utility policy as a transparent reference. Collect decision examples from simulated and authored behaviour. Each example must include the actor-local observation, legal candidate set, chosen action, outcome window, policy version and deterministic seed/cursor.

### Stage B — imitation learning
Train a small shared action-scoring model to reproduce curated baseline decisions and reviewed behavioural examples. Split evaluation by actor identity and scenario seed to detect memorization. Compare against the utility baseline on held-out scenarios. Do not train on future world facts or outcomes unavailable at decision time.

### Stage C — offline reinforcement learning
Only after traces contain reliable state/action/outcome transitions. Define separate reward components for survival, needs, relationships, role goals, resource stewardship and social outcomes. Report each component independently; a single survival reward will collapse behavioural diversity. Audit reward hacking and out-of-distribution actions.

### Stage D — accelerated multi-agent simulation
Use the exact TypeScript simulation as the source of truth for training rollouts. A Python/PyTorch trainer may orchestrate episodes, but must not maintain a divergent second copy of world rules. Establish conformance tests if a separate training environment is ever unavoidable.

### Stage E — model packaging
Export a versioned model (initially ONNX is a candidate format) behind the scorer interface. Keep inference at scheduled NPC decision points, not every frame. Freeze model versions for a game release; do not update weights during a live player session. Keep the deterministic baseline as a safe fallback.

## Evaluation gates

- Legal-action validity: 100%; the policy never invents an action.
- Deterministic replay: same observation, model version and decision cursor produce the same ranking within the supported runtime.
- No information leakage: observations contain only actor-known facts.
- Behaviour diversity: distinct profiles exhibit measurable differences without hard-coded per-NPC model weights.
- World stability: long-horizon economy, ecology, population and mortality remain within authored bounds.
- Robust fallback: unavailable, malformed or out-of-distribution model output cannot halt or corrupt the simulation.
- Explainability: each selected action has an inspectable score breakdown and decision provenance.

## Non-goals

- No LLM-generated actions, dialogue reasoning or world mutations.
- No model-authored combat damage, dice rolls, item quantities, market prices, deaths or quest branches.
- No separate neural network per NPC.
- No online continual learning in the player's active world.
- No claim that a learned policy creates consciousness or literal free will; player agency is provided by meaningful actions and consequential world rules.


## ML-02 — Headless simulation and trace export

The headless runner is a thin orchestration layer over `advanceLivingWorld`, not a second world simulator. Each episode creates a fresh canonical actor roster, assigns an explicit 32-bit seed, and advances the production reducer in accelerated 30-game-minute steps.

The runner captures each new trace before it can leave the living world's rolling 512-entry trace buffer. JSONL decision rows use schema `atom-npc-decision-v1` and carry episode index, world seed and the complete actor-local policy trace. Episode summary rows use `atom-npc-episode-v1` and record the simulated clock range, population status totals, active threats, event-kind totals, total exported decisions and final in-world trace-buffer size.

Run the CLI locally and redirect standard output to a dataset file:

```bash
pnpm sim:npc -- --episodes 8 --days 30 --seed 1200 > npc-traces.jsonl
```

Only `jsonl` output is accepted in this version. The CLI validates options and writes progress/data nowhere except stdout; invalid options and usage errors go to stderr. The episode runner accepts optional typed actor seeds for deterministic tests and custom simulation fixtures. It does not invoke a model trainer, change weights, access a database, or mutate the live player's save.

The export schema is versioned independently from save data. ML-03 can consume it for imitation-learning datasets and held-out evaluation without binding training tooling to the game's runtime.
