export type NorthernFaction = "justice-alliance" | "heavenly-demon" | "neutral";
export type AntagonistMode = "shared-world-boss" | "solo-campaign-boss";
export type StoryScene = {
  id: string;
  title: string;
  text: string;
  next?: string;
  faction?: NorthernFaction;
};

export const NORTHERN_MARCHES = {
  id: "northern-marches",
  name: "The Northern Marches",
  description:
    "A frontier of snowbound passes, salt roads, ruined watchtowers and old imperial fortresses, far beyond the Eastern Wilds and Cloudstep Mountains.",
  locations: [
    { id: "jade-gate", name: "Jade Gate City", description: "A fortified trade city where the three great powers maintain uneasy embassies." },
    { id: "white-ash-pass", name: "White Ash Pass", description: "A blizzard-cut mountain road used by smugglers and military caravans." },
    { id: "hollow-banner-fort", name: "Hollow Banner Fort", description: "An abandoned imperial fortress whose signal fires have begun burning again." },
    { id: "black-snow-monastery", name: "Black Snow Monastery", description: "A secluded sanctuary holding records of a forbidden martial lineage." },
    { id: "blood-mirror-marsh", name: "Blood Mirror Marsh", description: "A frozen wetland concealing an ancient battlefield and sealed passage." },
  ],
} as const;

export const NORTHERN_MARCHES_BUNDLE = {
  id: "northern-marches-01",
  title: "Ashes of the Ninefold Gate",
  subtitle: "A Northern Jianghu campaign",
  world: "jianghu",
  regionId: NORTHERN_MARCHES.id,
  continuity: {
    follows: ["herbalist", "azure", "moon", "river-toll", "silent-vein", "hermits-promise"],
    sharedWorldFacts: [
      "The Moon Shrine inscription and the stabilized or exploited Qi vein are known rumours in the north.",
      "The merchant routes restored at Riverbend have become strategically important.",
      "The Azure Mountain Sect is one voice among several powers, not the ruler of the whole Jianghu.",
    ],
  },
  premise:
    "A chain of vanished patrols and counterfeit imperial seals draws the player group to Jade Gate City. Three powers seek the Ninefold Gate, an ancient mechanism said to command the buried meridian beneath the northern frontier.",
  chapters: [
    {
      id: "arrival-at-jade-gate",
      title: "Chapter I — The City of Three Banners",
      summary: "Investigate the missing patrols, meet rival expeditions and discover that every faction has a different account of the Ninefold Gate.",
      scenes: [
        { id: "city-arrival", title: "Three Banners at the Gate", text: "Justice envoys, Heavenly Demon agents and unaffiliated escorts arrive in Jade Gate on the same night." },
        { id: "missing-patrol", title: "The Patrol That Never Returned", text: "A watch captain's final report bears a seal that should have been destroyed decades ago." },
        { id: "rival-expedition", title: "Another Set of Footprints", text: "A second player company is searching the same trail. They may become allies, rivals or temporary partners." },
      ],
    },
    {
      id: "oaths-in-the-snow",
      title: "Chapter II — Oaths in the Snow",
      summary: "Choose a political path, earn trust and decide who controls the supply route through White Ash Pass.",
      scenes: [
        { id: "justice-audience", title: "The Hall of Just Causes", text: "The Justice Alliance offers legitimacy and support, but demands public accountability." , faction: "justice-alliance" },
        { id: "demon-invitation", title: "A Letter in Black Wax", text: "The Heavenly Demon offers forbidden knowledge and strength, but expects loyalty to its cause.", faction: "heavenly-demon" },
        { id: "neutral-contract", title: "No Banner, No Master", text: "The neutral route lets the group broker contracts between powers and keep its independence.", faction: "neutral" },
      ],
    },
    {
      id: "the-ninefold-gate",
      title: "Chapter III — The Gate Beneath the World",
      summary: "Race rival expeditions to the buried gate and decide whether to seal, claim or destroy the meridian engine.",
      scenes: [
        { id: "fortress-siege", title: "The Hollow Banner Burns", text: "The abandoned fort becomes the staging ground for the final expedition." },
        { id: "marsh-descent", title: "The Road Beneath the Ice", text: "The group descends through the battlefield into the sealed passage." },
        { id: "final-convergence", title: "When the Banners Meet", text: "Rival groups converge on the same objective. Their earlier choices determine whether they cooperate, compete or fight." },
      ],
    },
  ],
  factions: {
    "justice-alliance": {
      name: "Justice Alliance",
      doctrine: "Preserve order, expose the conspiracy and prevent any single power from controlling the meridian.",
      advantages: ["Sect support", "Legal authority", "Reliable supply lines"],
      costs: ["Public obligations", "Faction scrutiny", "Compromises between sects"],
    },
    "heavenly-demon": {
      name: "Heavenly Demon",
      doctrine: "Break the old order, claim the meridian and impose strength over corrupt institutions.",
      advantages: ["Forbidden techniques", "Covert routes", "Demonic intelligence network"],
      costs: ["Hostility from orthodox sects", "Oaths of loyalty", "Escalating reprisals"],
    },
    neutral: {
      name: "Independent / Neutral",
      doctrine: "Serve no banner; preserve freedom of action and decide each alliance on its merits.",
      advantages: ["Access to multiple patrons", "Flexible contracts", "Lower faction restrictions"],
      costs: ["Limited institutional protection", "Higher negotiation costs", "Trust must be earned repeatedly"],
    },
  },
  antagonists: {
    shared: {
      id: "the-ninefold-regent",
      name: "The Ninefold Regent",
      role: "World-level antagonist",
      reveal: "A strategist using false imperial authority to force rival factions into a war over the buried meridian.",
    },
    solo: {
      id: "the-frost-veiled-tyrant",
      name: "The Frost-Veiled Tyrant",
      role: "Campaign antagonist",
      reveal: "A frontier warlord who has independently seized the gate's power and is using it to bind the northern clans.",
    },
  },
} as const;

export function resolveNorthernAntagonist(activeRivalPartyIds: readonly string[]) {
  const uniqueRivals = [...new Set(activeRivalPartyIds.filter((id) => id.trim().length > 0))];
  if (uniqueRivals.length > 0) {
    return {
      mode: "shared-world-boss" as const,
      antagonist: NORTHERN_MARCHES_BUNDLE.antagonists.shared,
      rivalPartyIds: uniqueRivals,
    };
  }
  return {
    mode: "solo-campaign-boss" as const,
    antagonist: NORTHERN_MARCHES_BUNDLE.antagonists.solo,
    rivalPartyIds: [],
  };
}

export function chooseNorthernFaction(faction: NorthernFaction) {
  return NORTHERN_MARCHES_BUNDLE.factions[faction];
}
