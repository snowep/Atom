import { npcIdentityKnown, type NpcId, type Save } from "@/jianghu/engine";

export type NpcDisplayPerson = { id: NpcId; name: string; role: string };

const hiddenNpcNames = new Set<NpcId>(["caravan-scout", "grove-hermit", "mu-qing", "black-veil-envoy"]);
const hiddenNpcOccupations = new Set<NpcId>(["shen-yue", "abbess-lian", "black-veil-envoy"]);

export function getNpcDisplayIdentity(save: Save, person: NpcDisplayPerson) {
  return {
    name: hiddenNpcNames.has(person.id) && !npcIdentityKnown(save, person.id, "name") ? "Unknown traveler" : person.name,
    role: hiddenNpcOccupations.has(person.id) && !npcIdentityKnown(save, person.id, "occupation") ? "Occupation unknown" : person.role,
  };
}
