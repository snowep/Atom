import type { Place } from "@/jianghu/engine";

/** Canonical campaign combat encounters, keyed by their valid world location. */
export const campaignEncounterByPlace: Partial<Record<Place, string>> = {
  forest: "Bamboo Bandit",
  valley: "Wild Boar",
  sect: "Outer Disciple",
  shrine: "Shrine Wraith",
  "river-town": "River Thug",
  "mountain-pass": "Mountain Wolf",
  "abandoned-mine": "Mine Raider",
  "hidden-grove": "Grove Warden",
};
