# M2 — Living World Implementation

**Status:** Implemented on feat/m2-living-world; CI and merge acceptance pending.  
**Target build:** v0.3.0.0  
**Base:** main at 257a5e612b0450b26cdbeaebedd8878ef5328853

## Delivered systems

### World clock and bounded simulation
- One persistent local world is seeded idempotently on first launch.
- The simulation uses a world-hour clock and a deterministic seed.
- The Node.js server starts a background scheduler; it checks for elapsed full world-hours once per minute and advances the simulation independently of browser activity.
- Returning after the server has been stopped applies up to 72 hours of offline progression. Additional elapsed time is skipped and the timestamp is advanced to the return time.
- A local inspection action can advance 1–24 hours through a validated API. The dashboard exposes a six-hour advance action.

### World geography and environment
- Seeded locations: Kaifeng, Whispering Bamboo Grove, Jade River Crossing and Azure Peak.
- Location connectivity is explicit; NPC travel is only allowed along configured connections.
- Each location persists season, weather, temperature and hazard level.
- Weather and temperature update on the world-day boundary.

### NPC simulation
- Four original NPCs have stable IDs, professions, personalities, needs, goals, daily schedules, inventories, faction membership and profession/martial skill values.
- Scheduled actions include work, gathering, training, travel, social interaction and rest.
- NPCs select fallback behavior from needs and current goals when no scheduled action exists.
- Work changes market stock and supply; gathering depletes local resource nodes; training changes martial skill and Qi/fatigue; rest recovers fatigue and Qi; travel changes physical location.
- Simulation behavior is deterministic for a fixed world seed, tick and NPC state. There is no AI model, external inference or internet dependency.

### Memory, relationships and information boundaries
- Events create memories only for NPCs physically present at the event location and directly involved actors.
- NPCs can share recent witnessed memories with socially receptive NPCs who are physically co-located. Rumors are marked separately and cannot recursively propagate as witnessed facts.
- Social interaction updates directional affinity and trust records.
- NPC memory, relationships and knowledge-source metadata persist in SQLite.

### Factions, resources, market and events
- Three factions/organizations have persistent doctrine, influence, treasury and goals.
- Resource nodes have finite capacity, stock and regeneration.
- Markets persist stock, base price, current price, supply and demand. NPC work and six-hour market cycles update state deterministically.
- NPC actions, travel, gathering and social activity are recorded as world events.

## API and interface

- GET /api/world — initialize if required, apply bounded offline catch-up, and return a world snapshot.
- POST /api/world/advance — accept a validated integer hour count from 1 to 24 and return the updated snapshot.
- /world — MUI v9 dashboard for clock, locations, resources, NPCs, goals, needs, faction state, relationships, market state and recent events.
- The background scheduler runs inside the local Node.js application process. It is guarded against duplicate starts during Next.js development reloads.

## M2 acceptance mapping

| Approved criterion | Implementation / test evidence |
|---|---|
| NPCs act without player prompts | Node process scheduler plus deterministic tick engine; schedule integration test |
| Schedules and goals create observable changes | Work, travel, gather, train, rest and social actions; world-event and relationship integration tests |
| Memory and relationships persist | SQLite world memories and relationship tables; reload integration test |
| NPC knowledge is bounded | Location-scoped witness memories and explicit local rumor propagation; knowledge-boundary integration test |
| World advances and persists across sessions | World clock and NPC/location state stored in SQLite; persistence integration test |
| Bounded, testable, reproducible simulation | 72-hour offline cap, 24-hour manual cap, seeded deterministic functions; unit and integration tests |

## Important limits at M2

- The initial world is a compact simulation sandbox, not the M3 first-playable story.
- The world does not yet expose player movement, contextual NPC dialogue, quests, player gathering, crafting, combat encounters or player transactions. Those are M3.
- Faction membership is seeded for NPCs; recruitment, faction diplomacy and player reputation remain later work.
- Market prices simulate local supply and demand but do not yet support player trading.
- NPC memories are structured summaries of simulated events; long-term semantic memory retrieval is not yet implemented.
- Multiplayer and shared-world authority are not implemented.
