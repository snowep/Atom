# Atom v0.5.3.1 — NPC and Living-World Patch

**Channel:** Development  
**Application version:** v0.5.3.1  
**Base:** v0.5.3.0  
**Package version:** 0.5.3 (npm package metadata uses three numeric components; the four-part Atom application version is authoritative in `atom-version.json`).

## What changed

### NPC planning and memory
- NPCs keep their normal daily schedules. When they have free time, they choose from sensible actions based on their needs, personality, skills, long-term goals, and nearby opportunities.
- NPCs can plan a journey of up to four travel steps to reach a goal, then perform that goal when they arrive. They can change plans when schedules or serious needs require it.
- Each NPC uses its own memories during conversations. An NPC does not automatically know what another NPC saw or heard.
- These decisions are deterministic: the same saved world and conditions produce repeatable results, and the existing game rules still validate actions.

### NPC decisions
- Tested the NPC planner against eight additional behavior profiles and 128 deterministic decisions.
- NPCs can now make meal decisions based on hunger.
- They eat food they already carry first. When they have no carried food, they can buy food locally, but only when they can afford it.
- When a meal is unavailable or unaffordable, they can continue with other suitable work instead of repeatedly attempting a failed purchase.

### Living world and economy
- Herbalists, innkeepers, blacksmiths, fishers, and farmers produce goods related to their professions.
- Local market stock changes because people produce and buy goods, not just because the clock advances.
- Weather, resource shortages, food shortages, and market changes can create persistent local world events.
- NPCs can pass limited rumors to other sociable NPCs. Each NPC remembers the rumor separately.
- Faction treasury and influence respond to member work and training.

### Tests and reliability
- Added planner evaluation for repeatability, feasible actions, behavior diversity, and four-hop travel goals.
- Added regression coverage for food affordability, profession production, local market behavior, world events, and rumor spread.
- The merged implementation passed the full required PR CI suites, including Chromium, Firefox, WebKit, and the Windows installer lifecycle.

## Updater and installer distribution

- The in-app updater can validate unsigned release installers using the exact public manifest version, source commit, file size and SHA-256 digest.
- Authenticode remains an additional publisher check when a release is signed; invalid signatures are rejected.
- Code signing is not required for CI to publish an installer. Windows may show a SmartScreen warning for an unsigned executable.
- Installs made with an older updater need a one-time manual installation of the unsigned-support build before future unsigned updates can be installed in-app.

## Save compatibility

- Existing local saves remain supported.
- Food stock is added to existing locations through an idempotent backfill.
- No external AI service, hosted inference, or new runtime dependency is introduced.

## Current limitations

This patch does not finish M4. Larger systems still missing include full ingredient/input costs for professions, complete crafting supply chains, merchant caravans between settlements, household stockpiles, perishable food, seasonal yields, and quests that react to world events.

No stable release is created. The first stable release remains v1.0.0.0 after M6 acceptance.
