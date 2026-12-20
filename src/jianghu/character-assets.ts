export const characterPartSlots = [
  { id: "build", label: "Body build", note: "Silhouette and proportions" },
  { id: "face", label: "Face", note: "Facial structure and features" },
  { id: "eyes", label: "Eyes", note: "Eye shape and gaze" },
  { id: "hair", label: "Hair", note: "Back hair, fringe and tie" },
  { id: "outfit", label: "Inner robes", note: "Base garment and collar" },
  { id: "outerwear", label: "Outer layer", note: "Coat, mantle and sleeves" },
  { id: "belt", label: "Waist", note: "Sash, belt and waist details" },
  { id: "headwear", label: "Headwear", note: "Hair ornaments and hats" },
  { id: "accessory", label: "Accessories", note: "Necklaces, beads and pendants" },
  { id: "weapon", label: "Weapon", note: "Weapon silhouette and finish" },
  { id: "backdrop", label: "Backdrop", note: "Portrait environment" },
  { id: "expression", label: "Expression", note: "Character expression" },
] as const;

export type CharacterPartSlot = (typeof characterPartSlots)[number]["id"];
export type CharacterParts = Record<CharacterPartSlot, string>;
export type CharacterPartAsset = {
  id: string;
  slot: CharacterPartSlot;
  name: string;
  description: string;
  color: string;
  accent: string;
};

const definitions: CharacterPartAsset[] = [
  { id: "build-slim", slot: "build", name: "Slender", description: "Light, agile proportions.", color: "#c99d7e", accent: "#786052" },
  { id: "build-trained", slot: "build", name: "Trained", description: "Balanced martial build.", color: "#c99d7e", accent: "#786052" },
  { id: "build-broad", slot: "build", name: "Broad", description: "Powerful shoulders and frame.", color: "#c99d7e", accent: "#786052" },
  { id: "face-refined", slot: "face", name: "Refined", description: "Narrow jaw and fine features.", color: "#d8b293", accent: "#9c6e5b" },
  { id: "face-angular", slot: "face", name: "Angular", description: "Defined jaw and cheekbones.", color: "#c99d7e", accent: "#8b5d4b" },
  { id: "face-weathered", slot: "face", name: "Weathered", description: "A seasoned wanderer's features.", color: "#bd9274", accent: "#805849" },
  { id: "eyes-calm", slot: "eyes", name: "Calm", description: "Quiet, observant eyes.", color: "#241f20", accent: "#eee0ce" },
  { id: "eyes-sharp", slot: "eyes", name: "Sharp", description: "Focused martial gaze.", color: "#201a1c", accent: "#f4e7d8" },
  { id: "eyes-tired", slot: "eyes", name: "Tired", description: "A restrained, weary gaze.", color: "#302326", accent: "#e5d3c3" },
  { id: "hair-topknot", slot: "hair", name: "High topknot", description: "Traditional tied warrior hair.", color: "#171719", accent: "#806348" },
  { id: "hair-long", slot: "hair", name: "Long flowing", description: "Long hair flowing behind the shoulders.", color: "#171719", accent: "#51404a" },
  { id: "hair-braid", slot: "hair", name: "Warrior braid", description: "A practical braid with a tied tail.", color: "#211a1b", accent: "#a27a4c" },
  { id: "outfit-ivory", slot: "outfit", name: "Ivory travel robes", description: "Layered pale robes with dark trim.", color: "#e4ddce", accent: "#8e8170" },
  { id: "outfit-charcoal", slot: "outfit", name: "Charcoal robes", description: "Dark robes with muted silver edging.", color: "#34383d", accent: "#a7a9a5" },
  { id: "outfit-azure", slot: "outfit", name: "Azure sect robes", description: "Deep blue robes with pale trim.", color: "#344d70", accent: "#c0cbd1" },
  { id: "outfit-moon", slot: "outfit", name: "Moonlit robes", description: "Pale ceremonial layers with restrained silver trim.", color: "#b6b6aa", accent: "#d5c58b" },
  { id: "outfit-river", slot: "outfit", name: "River merchant coat", description: "A practical coat with river-red stitching.", color: "#76504a", accent: "#d4a26f" },
  { id: "outerwear-none", slot: "outerwear", name: "No outer layer", description: "Simple inner robes.", color: "#000000", accent: "#000000" },
  { id: "outerwear-mantle", slot: "outerwear", name: "Wandering mantle", description: "A broad shoulder mantle.", color: "#6c5145", accent: "#c3a47b" },
  { id: "outerwear-cloak", slot: "outerwear", name: "Long cloak", description: "A dramatic travel cloak.", color: "#242b32", accent: "#8e9ba4" },
  { id: "belt-sash", slot: "belt", name: "Cloth sash", description: "A tied cloth waist sash.", color: "#9b754e", accent: "#e0c28b" },
  { id: "belt-leather", slot: "belt", name: "Leather belt", description: "A practical leather belt.", color: "#49352c", accent: "#c39b69" },
  { id: "belt-azure", slot: "belt", name: "Azure knot", description: "A sect sash with a hanging knot.", color: "#344e78", accent: "#b5c8d8" },
  { id: "headwear-none", slot: "headwear", name: "None", description: "Uncovered hair.", color: "#000000", accent: "#000000" },
  { id: "headwear-pin", slot: "headwear", name: "Jade hairpin", description: "A simple jade hairpin.", color: "#789b83", accent: "#d4e2c6" },
  { id: "headwear-hat", slot: "headwear", name: "Straw hat", description: "A broad woven travel hat.", color: "#9b8052", accent: "#e0c99d" },
  { id: "accessory-none", slot: "accessory", name: "None", description: "No additional accessory.", color: "#000000", accent: "#000000" },
  { id: "accessory-jade", slot: "accessory", name: "Jade pendant", description: "A carved jade pendant.", color: "#719a83", accent: "#d0e0bd" },
  { id: "accessory-beads", slot: "accessory", name: "Prayer beads", description: "Dark wooden beads around the neck.", color: "#49352c", accent: "#c9a16d" },
  { id: "weapon-straight-sword", slot: "weapon", name: "Straight sword", description: "A classic straight-edged jian.", color: "#bac5c9", accent: "#dce4e2" },
  { id: "weapon-sheathed", slot: "weapon", name: "Sheathed sword", description: "A sword carried at the waist.", color: "#4a3730", accent: "#b99a6b" },
  { id: "weapon-spear", slot: "weapon", name: "Spear", description: "A long spear with a steel head.", color: "#aeb9bb", accent: "#8e5547" },
  { id: "weapon-jade-sword", slot: "weapon", name: "Jade-inlaid sword", description: "A straight sword with jade fittings.", color: "#719a83", accent: "#d0e0bd" },
  { id: "weapon-black-iron-sword", slot: "weapon", name: "Black-iron sword", description: "A darkened steel blade and fittings.", color: "#30383d", accent: "#a4a9a5" },
  { id: "weapon-moon-silver-sword", slot: "weapon", name: "Moon-silver sword", description: "A pale blade with cool silver fittings.", color: "#aab7c4", accent: "#e1e5df" },
  { id: "backdrop-mist", slot: "backdrop", name: "Mountain mist", description: "Layered mountains and drifting mist.", color: "#586c70", accent: "#d9d4c5" },
  { id: "backdrop-bamboo", slot: "backdrop", name: "Bamboo grove", description: "A shadowed bamboo grove.", color: "#354d43", accent: "#c6b78f" },
  { id: "backdrop-ink", slot: "backdrop", name: "Ink wash", description: "Monochrome ink-wash mountains.", color: "#454a4c", accent: "#e0d9c9" },
  { id: "expression-composed", slot: "expression", name: "Composed", description: "Calm and controlled.", color: "#6e4437", accent: "#6e4437" },
  { id: "expression-determined", slot: "expression", name: "Determined", description: "Focused and resolute.", color: "#6e4437", accent: "#6e4437" },
  { id: "expression-smirk", slot: "expression", name: "Smirk", description: "A faint confident smile.", color: "#6e4437", accent: "#6e4437" },
];

export const characterPartCatalog = Object.fromEntries(
  definitions.map((definition) => [definition.id, definition]),
) as Record<string, CharacterPartAsset>;

export const characterPartOptions = characterPartSlots.map((slot) => ({
  ...slot,
  options: definitions.filter((definition) => definition.slot === slot.id),
}));

export function defaultCharacterParts(): CharacterParts {
  return {
    build: "build-trained",
    face: "face-angular",
    eyes: "eyes-sharp",
    hair: "hair-topknot",
    outfit: "outfit-ivory",
    outerwear: "outerwear-mantle",
    belt: "belt-sash",
    headwear: "headwear-none",
    accessory: "accessory-jade",
    weapon: "weapon-straight-sword",
    backdrop: "backdrop-mist",
    expression: "expression-composed",
  };
}

export function restoreCharacterParts(raw: unknown): CharacterParts {
  const defaults = defaultCharacterParts();
  if (!raw || typeof raw !== "object") return defaults;
  const candidate = raw as Record<string, unknown>;
  for (const slot of characterPartSlots) {
    const id = candidate[slot.id];
    if (typeof id === "string" && characterPartCatalog[id]?.slot === slot.id) {
      defaults[slot.id] = id;
    }
  }
  return defaults;
}
