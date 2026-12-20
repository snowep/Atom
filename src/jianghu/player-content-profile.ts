import type { Save } from "./engine";
import type { PlayerContentProfile } from "./player-content";

export function playerContentProfileFromSave(save: Save): PlayerContentProfile {
  return {
    flags: save.flags,
    completedQuests: save.completed,
    npcTrust: Object.fromEntries(
      Object.entries(save.npcStates).map(([npcId, state]) => [npcId, state.trust]),
    ),
    skills: Object.fromEntries(
      Object.entries(save.skills).map(([skillId, progress]) => [skillId, progress.level]),
    ),
    realmId: save.cultivationRealmId,
    factionReputation: save.factionReputation,
    knownHerbs: save.knownHerbs,
  };
}
