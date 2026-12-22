export type ContentRarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
export type UnlockRequirement =
  | { kind: "flag"; id: string }
  | { kind: "quest"; id: string }
  | { kind: "npc-trust"; npcId: string; minimum: number }
  | { kind: "skill"; skillId: string; minimum: number }
  | { kind: "realm"; minimumRealmId: string }
  | { kind: "faction-reputation"; factionId: string; minimum: number }
  | { kind: "herb-knowledge"; herbId: string };

export type PlayerContentProfile = {
  flags: readonly string[];
  completedQuests: readonly string[];
  npcTrust: Readonly<Record<string, number>>;
  skills: Readonly<Record<string, number>>;
  realmId: string;
  factionReputation: Readonly<Record<string, number>>;
  knownHerbs: readonly string[];
};

export type PlayerClassDefinition = {
  id: string;
  name: string;
  category: "martial" | "support" | "mystic";
  rarity: ContentRarity;
  description: string;
  combatRole: string;
  signatureSkills: readonly string[];
  startingTechnique: string;
  unlock: readonly UnlockRequirement[];
};

export const PLAYER_CLASSES = [
  { id: "sword-disciple", name: "Sword Disciple", category: "martial", rarity: "common", description: "A balanced sword practitioner who values timing, reach and clean technique.", combatRole: "Versatile melee damage", signatureSkills: ["swordsmanship", "footwork"], startingTechnique: "Three Point Form", unlock: [] },
  { id: "iron-body", name: "Iron Body Adept", category: "martial", rarity: "common", description: "A close-range fighter who tempers muscle, bone and breath.", combatRole: "Durable front line", signatureSkills: ["unarmed", "constitution"], startingTechnique: "Iron Palm", unlock: [] },
  { id: "spear-vanguard", name: "Spear Vanguard", category: "martial", rarity: "uncommon", description: "Controls distance with disciplined thrusts and sweeping formations.", combatRole: "Reach and zone control", signatureSkills: ["polearms", "perception"], startingTechnique: "Rising Spear", unlock: [{ kind: "skill", skillId: "polearms", minimum: 2 }] },
  { id: "shadow-walker", name: "Shadow Walker", category: "martial", rarity: "rare", description: "Uses misdirection, stealth and precise openings rather than prolonged exchanges.", combatRole: "Ambush and evasion", signatureSkills: ["footwork", "perception"], startingTechnique: "Silent Step", unlock: [{ kind: "skill", skillId: "footwork", minimum: 4 }, { kind: "flag", id: "shadow-trial-passed" }] },
  { id: "qi-weaver", name: "Qi Weaver", category: "mystic", rarity: "uncommon", description: "Shapes internal energy into controlled techniques and defensive fields.", combatRole: "Qi technique specialist", signatureSkills: ["cultivation", "spirit"], startingTechnique: "Circulating Breath", unlock: [{ kind: "skill", skillId: "cultivation", minimum: 2 }] },
  { id: "formation-scholar", name: "Formation Scholar", category: "mystic", rarity: "rare", description: "Studies terrain, symbols and formation logic to control the battlefield.", combatRole: "Tactical support", signatureSkills: ["perception", "social"], startingTechnique: "Four Gate Array", unlock: [{ kind: "quest", id: "the-four-stone-pattern" }] },
  { id: "battle-medic", name: "Battle Medic", category: "support", rarity: "uncommon", description: "Keeps allies alive through field diagnosis, emergency treatment and medicine.", combatRole: "Healing and condition recovery", signatureSkills: ["herbalism", "perception"], startingTechnique: "Pressure-Point Stabilization", unlock: [{ kind: "skill", skillId: "herbalism", minimum: 3 }] },
  { id: "heavenly-doctor", name: "Heavenly Doctor", category: "support", rarity: "legendary", description: "A near-mythical physician able to read meridians, identify spiritual poisons and restore damaged foundations.", combatRole: "Legendary healer and purifier", signatureSkills: ["herbalism", "medicine", "cultivation"], startingTechnique: "Nine Meridian Restoration", unlock: [{ kind: "quest", id: "the-last-pulse" }, { kind: "npc-trust", npcId: "shen-yue", minimum: 90 }, { kind: "herb-knowledge", herbId: "nine-leaf-soul-lotus" }, { kind: "flag", id: "refused-the-imperial-seal" }] },
  { id: "sword-saint", name: "Sword Saint", category: "martial", rarity: "legendary", description: "A sword path attained through insight, restraint and a deed witnessed by the Jianghu.", combatRole: "Legendary single-target sword master", signatureSkills: ["swordsmanship", "perception", "cultivation"], startingTechnique: "One Thought, One Sword", unlock: [{ kind: "quest", id: "the-sword-without-a-name" }, { kind: "npc-trust", npcId: "mu-qing", minimum: 90 }, { kind: "realm", minimumRealmId: "martial-saint" }, { kind: "flag", id: "sheath-the-sword-at-dawn" }] },
] as const satisfies readonly PlayerClassDefinition[];

export type PlayerClassId = (typeof PLAYER_CLASSES)[number]["id"];

export type ProfessionDefinition = {
  id: string;
  name: string;
  rarity: ContentRarity;
  category: "gathering" | "crafting" | "service" | "scholarship" | "beast";
  description: string;
  specialties: readonly string[];
  unlock: readonly UnlockRequirement[];
};

export const PROFESSIONS = [
  { id: "herbalist", name: "Herbalist", rarity: "common", category: "gathering", description: "Identify, cultivate and gather medicinal plants.", specialties: ["field identification", "herb preservation"], unlock: [] },
  { id: "physician", name: "Physician", rarity: "uncommon", category: "service", description: "Diagnose injuries, illnesses, poisons and meridian disorders.", specialties: ["diagnosis", "treatment"], unlock: [{ kind: "skill", skillId: "herbalism", minimum: 2 }] },
  { id: "alchemist", name: "Alchemist", rarity: "uncommon", category: "crafting", description: "Refine herbs, minerals and spiritual ingredients into pills and medicines.", specialties: ["pill refinement", "ingredient compatibility"], unlock: [{ kind: "quest", id: "the-first-furnace" }] },
  { id: "blacksmith", name: "Blacksmith", rarity: "common", category: "crafting", description: "Forge, repair and temper weapons, armor and tools.", specialties: ["weapon forging", "armor repair"], unlock: [] },
  { id: "tailor", name: "Tailor", rarity: "common", category: "crafting", description: "Make robes, armor layers, travel clothes and sect uniforms.", specialties: ["garment construction", "dyeing"], unlock: [] },
  { id: "merchant", name: "Merchant", rarity: "common", category: "service", description: "Trade goods, read market demand and build caravan relationships.", specialties: ["barter", "market intelligence"], unlock: [] },
  { id: "cook", name: "Cook", rarity: "common", category: "crafting", description: "Prepare meals that restore stamina and provide temporary nourishment.", specialties: ["camp meals", "preservation"], unlock: [] },
  { id: "scribe", name: "Scribe", rarity: "uncommon", category: "scholarship", description: "Copy manuals, decode inscriptions and preserve historical records.", specialties: ["translation", "archival research"], unlock: [{ kind: "skill", skillId: "perception", minimum: 2 }] },
  { id: "talismanist", name: "Talismanist", rarity: "rare", category: "crafting", description: "Write seals that store simple, deterministic spiritual effects.", specialties: ["warding seals", "paper talismans"], unlock: [{ kind: "quest", id: "ink-under-the-moon" }] },
  { id: "formation-master", name: "Formation Master", rarity: "rare", category: "scholarship", description: "Design arrays that influence movement, concealment and defensive positions.", specialties: ["terrain arrays", "ward networks"], unlock: [{ kind: "quest", id: "the-four-stone-pattern" }] },
  { id: "beast-tamer", name: "Beast Tamer", rarity: "rare", category: "beast", description: "Understand animal behavior and build trust with Jianghu beasts.", specialties: ["tracking", "bonding"], unlock: [{ kind: "flag", id: "saved-the-white-fox" }] },
  { id: "heavenly-physician", name: "Heavenly Physician", rarity: "legendary", category: "service", description: "A legendary occupation title reserved for the one who restores a broken meridian without demanding payment.", specialties: ["meridian restoration", "soul-pulse diagnosis"], unlock: [{ kind: "quest", id: "the-last-pulse" }, { kind: "npc-trust", npcId: "shen-yue", minimum: 90 }, { kind: "herb-knowledge", herbId: "nine-leaf-soul-lotus" }] },
] as const satisfies readonly ProfessionDefinition[];

export type ProfessionId = (typeof PROFESSIONS)[number]["id"];

export const SECTS = [
  { id: "azure-mountain", name: "Azure Mountain Sect", alignment: "orthodox", region: "Cloudstep Mountains", doctrine: "Discipline, measured technique and service to the local people.", entry: "Pass the outer-court trial or receive a personal recommendation.", ranks: ["Outer Disciple", "Inner Disciple", "Core Disciple", "Hall Elder", "Peak Master", "Sect Master"], signatureArts: ["Cloudstep Sword", "Still Lake Breathing"] },
  { id: "white-crane", name: "White Crane Pavilion", alignment: "orthodox", region: "Southern Reaches", doctrine: "Graceful movement, medicine and the preservation of life.", entry: "Demonstrate restraint and complete a healing commission.", ranks: ["Guest Student", "Crane Disciple", "Senior Disciple", "Pavilion Healer", "Pavilion Elder"], signatureArts: ["Crane Wing Steps", "White Feather Needle"] },
  { id: "iron-citadel", name: "Iron Citadel", alignment: "orthodox", region: "Northern Marches", doctrine: "Strength is proven by protecting those who cannot protect themselves.", entry: "Survive the iron gate trial and swear the protector's oath.", ranks: ["Gate Aspirant", "Iron Guard", "Hall Captain", "Citadel Elder", "Warden"], signatureArts: ["Mountain-Breaking Fist", "Iron Wall Scripture"] },
  { id: "moon-shrine-order", name: "Order of the Moon Shrine", alignment: "unorthodox", region: "Eastern Wilds", doctrine: "Old knowledge must be understood before it is judged.", entry: "Translate a shrine inscription and return its stolen offering.", ranks: ["Keeper's Guest", "Lantern Bearer", "Moon Reader", "Shrine Guardian", "Night Abbot"], signatureArts: ["Moon-Thread Palm", "Silent Incense Method"] },
  { id: "heavenly-demon-palace", name: "Heavenly Demon Palace", alignment: "demonic", region: "Black Ridge", doctrine: "Power without self-mastery is merely another chain.", entry: "Earn recognition through a personal deed; lineage alone grants no rank.", ranks: ["Outer Disciple", "Blood Disciple", "Inner Disciple", "Demon Envoy", "Demon Elder", "Palace Lord"], signatureArts: ["Crimson Meridian Art", "Heavenly Demon Palm"] },
  { id: "hidden-sword-villa", name: "Hidden Sword Villa", alignment: "neutral", region: "Jade Coast", doctrine: "The sword is a promise; draw it only when prepared to answer for it.", entry: "Return a lost sword and explain why it should be drawn.", ranks: ["Guest", "Sword Attendant", "Named Disciple", "Sword Keeper", "Villa Master"], signatureArts: ["Nameless Sword Intent", "Returning Tide Cut"] },
] as const;

export const FACTIONS = [
  { id: "justice-alliance", name: "Justice Alliance", alignment: "orthodox", description: "A coalition of sects, clans and local defenders that claims to uphold order.", reputationTracks: ["trust", "merit", "influence"], ranks: ["Ally", "Trusted Member", "Merit Bearer", "Hall Envoy", "Alliance Elder"], rankThresholds: [0, 20, 50, 80, 120], rivals: ["heavenly-demon", "black-banner"] },
  { id: "heavenly-demon", name: "Heavenly Demon", alignment: "demonic", description: "A powerful network of demon-path sects united by strength, ambition and internal rivalry.", reputationTracks: ["recognition", "fear", "favor"], ranks: ["Outsider", "Blood Disciple", "Recognized Envoy", "Demon Elder", "Palace Lord"], rankThresholds: [0, 20, 50, 80, 120], rivals: ["justice-alliance", "moon-court"] },
  { id: "merchant-guild", name: "Jade River Merchant Guild", alignment: "neutral", description: "Controls caravans, markets, ferries and much of the Jianghu's information flow.", reputationTracks: ["credit", "trade", "protection"], ranks: ["Guest Trader", "Registered Broker", "Route Master", "Guild Envoy", "Guild Elder"], rankThresholds: [0, 20, 50, 80, 120], rivals: ["black-banner"] },
  { id: "black-banner", name: "Black Banner Society", alignment: "unorthodox", description: "A loose confederation of smugglers, mercenaries and displaced fighters.", reputationTracks: ["contracts", "fear", "secrets"], ranks: ["Contractor", "Banner Member", "Black Captain", "Warlord", "Banner Lord"], rankThresholds: [0, 20, 50, 80, 120], rivals: ["justice-alliance", "merchant-guild"] },
  { id: "moon-court", name: "Moon Court", alignment: "hidden", description: "A discreet network of shrine keepers and record custodians guarding forbidden histories.", reputationTracks: ["trust", "knowledge", "oaths"], ranks: ["Uninitiated", "Lantern Keeper", "Moon Reader", "Archive Guardian", "Court Keeper"], rankThresholds: [0, 20, 50, 80, 120], rivals: ["heavenly-demon"] },
  { id: "independent", name: "Independent Jianghu", alignment: "neutral", description: "Wanderers who refuse formal allegiance and build influence through deeds.", reputationTracks: ["renown", "honor", "debt"], ranks: ["Wanderer", "Known Wanderer", "Renowned Independent", "Jianghu Luminary"], rankThresholds: [0, 30, 70, 110], rivals: [] },
] as const;

export const CULTIVATION_REALMS = [
  { id: "third-rate-warrior", name: "Third-Tier Warrior", order: 1, stages: 3, breakthrough: "Build a stable stance and complete basic meridian circulation.", description: "An ordinary fighter beginning to understand martial discipline." },
  { id: "second-rate-warrior", name: "Second-Tier Warrior", order: 2, stages: 3, breakthrough: "Refine breath control and demonstrate reliable technique under pressure.", description: "A trained martial artist with consistent internal coordination." },
  { id: "first-rate-warrior", name: "First-Tier Warrior", order: 3, stages: 3, breakthrough: "Unify body, breath and intent through a recognized martial trial.", description: "A proven fighter whose technique can influence a small battlefield." },
  { id: "peak-mortal", name: "Peak Mortal", order: 4, stages: 3, breakthrough: "Reach the limit of mortal conditioning and open the first inner gate.", description: "The summit of ordinary martial training." },
  { id: "houtian", name: "Houtian — Acquired Realm", order: 5, stages: 9, breakthrough: "Form a stable Qi cycle through all primary meridians.", description: "Internal energy can be consciously circulated and applied." },
  { id: "xiantian", name: "Xiantian — Innate Realm", order: 6, stages: 9, breakthrough: "Refine acquired Qi into an innate source without destabilizing the dantian.", description: "Qi becomes self-sustaining and can reinforce techniques beyond mortal limits." },
  { id: "grandmaster", name: "Grandmaster", order: 7, stages: 9, breakthrough: "Create a personal martial intent recognized by the world.", description: "A master whose intent can suppress lesser practitioners." },
  { id: "great-grandmaster", name: "Great Grandmaster", order: 8, stages: 9, breakthrough: "Manifest martial intent beyond the body and sustain it.", description: "A rare authority capable of changing the outcome of regional conflicts." },
  { id: "martial-ancestor", name: "Martial Ancestor", order: 9, stages: 9, breakthrough: "Establish a complete martial domain and survive its backlash.", description: "A living founder whose methods can shape generations." },
  { id: "martial-sovereign", name: "Martial Sovereign", order: 10, stages: 9, breakthrough: "Unify domain, Qi and will into a sovereign field.", description: "A dominant figure whose presence can decide the fate of a sect." },
  { id: "martial-saint", name: "Martial Saint", order: 11, stages: 9, breakthrough: "Understand the principle behind one's path and embody it without contradiction.", description: "A near-mythic practitioner whose technique expresses a profound principle." },
  { id: "martial-emperor", name: "Martial Emperor", order: 12, stages: 9, breakthrough: "Command a principle across a vast territory and withstand its karmic cost.", description: "A ruler-class cultivator whose choices reshape the wider Jianghu." },
  { id: "martial-god", name: "Martial God", order: 13, stages: 9, breakthrough: "Transcend the limits of a single martial principle.", description: "A legendary existence from stories and fragmented historical records." },
  { id: "heavenly-transcendent", name: "Heavenly Transcendent", order: 14, stages: 9, breakthrough: "Resolve the final contradiction between mortal will and the Heavenly Dao.", description: "The highest known realm; almost no reliable records confirm an arrival." },
] as const;

export const NPC_CODEX = [
  { id: "herbalist", name: "Mei Qinglan", role: "Village herbalist", factionId: "willowbank", home: "Willowbank Village", disposition: "Patient but fiercely protective of rare medicine.", secrets: ["She recognizes the scent of a forbidden soul herb.", "Her mentor vanished after treating a masked patient."], questHooks: ["the-last-pulse", "missing-herbalist"], relationships: ["Lin Zhaoyu · apprentice", "Willowbank elders · patients"], tradeInventory: ["field poultice", "Moon Herb tea", "dried medicinal leaves"], knownTopics: ["herb identification", "the missing herbalist", "forbidden soul medicine"], schedule: "Village by day; South Gate Market on some evenings." },
  { id: "shen-yue", name: "Shen Wenyue", role: "Disgraced physician", factionId: "independent", home: "White Crane Pavilion ruins", disposition: "Cold, exacting and unwilling to teach those who seek fame.", secrets: ["She once served the imperial court.", "She carries the final page of the Meridian Reversal Canon."], questHooks: ["the-last-pulse"], relationships: ["White Crane Pavilion", "Imperial Court · former employer"], tradeInventory: ["sealed silver needles", "Meridian Reversal Canon fragment"], knownTopics: ["meridian damage", "soul-pulse diagnosis", "the imperial seal"], schedule: "Appears only after the White Crane ruins are discovered." },
  { id: "mu-qing", name: "Mu Qingxuan", role: "Blind sword hermit", factionId: "independent", home: "Nameless Sword Ridge", disposition: "Quiet, observant and severe about needless violence.", secrets: ["He defeated the previous Sword Saint but refused the title.", "He can hear a sword's balance from its draw."], questHooks: ["the-sword-without-a-name"], relationships: ["Qiao Tiehan", "Han Zhengyuan · former student"], tradeInventory: ["broken nameless sword", "whetstone", "sword-intent rubbing"], knownTopics: ["sword intent", "restraint", "the previous Sword Saint"], schedule: "At the ridge at dawn after the player returns a broken sword." },
  { id: "qiao-forgemaster", name: "Qiao Tiehan", role: "Retired forgemaster", factionId: "independent", home: "Hollow Iron Mine", disposition: "Gruff, loyal to craft and suspicious of wealthy patrons.", secrets: ["He forged a blade that was never delivered.", "The blade's maker mark matches a sealed royal archive."], questHooks: ["the-unfinished-edge"], relationships: ["Mu Qingxuan · former client", "Hollow Iron miners"], tradeInventory: ["tempered iron ingot", "unfinished blade", "weapon repair kit"], knownTopics: ["maker marks", "iron tempering", "the sealed royal archive"], schedule: "Mine during the day; Cloudbreak Pass at dusk." },
  { id: "abbess-lian", name: "Lian Huizhen", role: "Moon Shrine keeper", factionId: "moon-shrine", home: "Ruined Moon Shrine", disposition: "Measured and deeply protective of old records.", secrets: ["She knows the original names of the Moon Court.", "She hides a map beneath the incense altar."], questHooks: ["ink-under-the-moon"], relationships: ["Moon Court", "Shen Wenyue · old acquaintance"], tradeInventory: ["shrine incense", "inscription rubbing", "sealed archive key"], knownTopics: ["Moon Court history", "shrine inscriptions", "hidden routes"], schedule: "Shrine at dusk and night." },
  { id: "caravan-scout", name: "Lu Rui'an", role: "Caravan scout", factionId: "merchant-guild", home: "Lantern River Town", disposition: "Practical, sociable and careful with promises.", secrets: ["He tracks a missing caravan that never entered the northern pass.", "He sells rumors only after confirming them."], questHooks: ["the-silent-caravan"], relationships: ["Jade River Merchant Guild", "Lin · forest contact"], tradeInventory: ["caravan ledger", "route maps", "verified rumors"], knownTopics: ["caravan routes", "market prices", "missing travelers"], schedule: "River Town by day; market after sunset." },
  { id: "instructor", name: "Han Zhengyuan", role: "Azure Mountain instructor", factionId: "azure-sect", home: "Azure Mountain Sect", disposition: "Demanding but fair; remembers every disciple who kept an oath.", secrets: ["He once trained under Mu Qing.", "He knows the first verse of the nameless sword manual."], questHooks: ["the-sword-without-a-name"], relationships: ["Azure Mountain Sect", "Mu Qingxuan · former teacher"], tradeInventory: ["training manual", "practice sword", "sect travel pass"], knownTopics: ["sect admission", "sword forms", "outer-court rivalries"], schedule: "Outer Court in the afternoon." },
  { id: "black-veil-envoy", name: "Yan Wusheng", role: "Heavenly Demon intermediary", factionId: "heavenly-demon", home: "Black Ridge", disposition: "Courteous, dangerous and interested in deeds rather than titles.", secrets: ["The envoy is testing candidates for a succession dispute.", "A rival faction has already infiltrated the palace."], questHooks: ["the-red-oath"], relationships: ["Heavenly Demon Palace", "Justice Alliance · rival"], tradeInventory: ["sealed black invitation", "coded faction token"], knownTopics: ["succession dispute", "faction recognition", "the red oath"], schedule: "Only appears when Heavenly Demon recognition reaches 40." },
  { id: "lin", name: "Lin Zhaoyu", role: "Herbalist apprentice", factionId: "willowbank", home: "Willowbank Village", disposition: "Curious and brave, though quick to underestimate danger.", secrets: ["He found a hidden path behind the old shrine.", "He has seen the same white fox near three different herb sites."], questHooks: ["missing-herbalist", "the-white-fox"], relationships: ["Mei Qinglan · mentor", "Lin Yueqin · grandmother"], tradeInventory: ["herb pouch", "rough forest map", "white-fox sketch"], knownTopics: ["hidden forest paths", "white fox sightings", "herb gathering"], schedule: "Forest by day; village after rescue." },,
  { id: "grandmother", name: "Lin Yueqin", role: "Willowbank household elder", factionId: "willowbank", home: "Willowbank Village", disposition: "Practical, warm when trust is earned, and sharply protective of children.", secrets: ["She knows Lin Zhaoyu has crossed the marked paths before.", "She keeps the household's flood and harvest records."], questHooks: ["missing-herbalist", "willowbank-aftermath"], relationships: ["Lin Zhaoyu · grandson", "Lin Shun · late husband", "Lin Wei · son"], tradeInventory: ["woven travel wraps", "household provisions", "old river-road notes"], knownTopics: ["Lin family", "village history", "safe forest paths"], schedule: "Willowbank by day; retires to the Lin household after dusk." },
  { id: "gatekeeper", name: "Zhao Shouyi", role: "Azure Mountain outer gatekeeper", factionId: "azure-sect", home: "Azure Mountain Sect", disposition: "Formal, observant, and consistent about admission rules.", secrets: ["He records outsiders who show restraint as carefully as those who show strength.", "His family has guarded the mountain approach for three generations."], questHooks: ["azure"], relationships: ["Han Zhengyuan · colleague", "Bai Cheng’an · outer-court student"], tradeInventory: ["sect visitor pass", "mountain route notice", "training-yard schedule"], knownTopics: ["sect admission", "mountain patrols", "outer-court conduct"], schedule: "At the mountain gate during morning, afternoon and evening; absent at night." },
  { id: "outer-disciple", name: "Bai Cheng’an", role: "Azure Mountain outer-court disciple", factionId: "azure-sect", home: "Azure Mountain Sect", disposition: "Competitive and direct, but respects proven discipline.", secrets: ["He practises after curfew because his official training is behind his peers.", "He fears losing his scholarship and returning to freight work."], questHooks: ["azure", "disciple-training", "sect-duel"], relationships: ["Han Zhengyuan · instructor", "Zhao Shouyi · gatekeeper"], tradeInventory: ["practice sword", "training notes", "spare cloth wraps"], knownTopics: ["outer-court training", "sparring rules", "student rivalries"], schedule: "Training yard by day; South Gate Market on some evenings." },
  { id: "market-trader", name: "Guo Wenchang", role: "Independent market broker", factionId: "merchant-guild", home: "South Gate Market", disposition: "Sociable, quick with prices, and careful with promises.", secrets: ["He withholds unverified rumours until he can confirm them.", "He tracks which suppliers are under faction pressure."], questHooks: ["moon", "river-toll"], relationships: ["Lu Rui’an · route contact", "Jade River Merchant Guild · trade network"], tradeInventory: ["field supplies", "manual copies", "ore and tool stock", "verified route rumours"], knownTopics: ["market prices", "caravan schedules", "Moon Shrine rumour"], schedule: "South Gate Market throughout the day; closes after sunset." },
  { id: "mine-foreman", name: "Qiao Shide", role: "Retired Hollow Iron Mine foreman", factionId: "independent", home: "Hollow Iron Mine", disposition: "Gruff, cautious, and practical about structural danger.", secrets: ["He heard the lower gallery pulse before the mine was abandoned.", "He keeps old survey notes because the first closure warning was ignored."], questHooks: ["silent-vein"], relationships: ["Qiao Tiehan · fellow mine worker", "Hollow Iron miners · former crew"], tradeInventory: ["mine survey notes", "iron samples", "support timber"], knownTopics: ["mine structure", "Qi vein", "mountain safety"], schedule: "At the mine by day; checks Cloudbreak Pass before dusk." },
  { id: "grove-hermit", name: "Mo Cangshan", role: "Reclusive cultivator", factionId: "independent", home: "Stillwater Hidden Grove", disposition: "Quiet, patient, and unwilling to teach the impatient.", secrets: ["He recognises the Moon Shrine inscription as part of a larger breathing method.", "He withdrew after a student used his teaching to overpower weaker disciples."], questHooks: ["hermits-promise", "silent-vein"], relationships: ["Mu Qingxuan · fellow recluse", "former students · estranged"], tradeInventory: ["breathing-method notes", "dried grove herbs", "simple meditation beads"], knownTopics: ["Stillwater Grove", "Qi circulation", "restraint"], schedule: "Hidden Grove at dawn and evening; valley during the afternoon." }
] as const;

export type HerbDefinition = {
  id: string;
  name: string;
  rarity: ContentRarity;
  category: "medicinal" | "spiritual" | "toxic" | "catalyst";
  habitats: readonly string[];
  seasons: readonly string[];
  appearance: string;
  properties: readonly string[];
  uses: readonly string[];
  cautions: string;
  lore: string;
};

export const HERB_CODEX = [
  { id: "frost-lotus", name: "Frost Lotus", rarity: "rare", category: "spiritual", habitats: ["wetland", "riverbank"], seasons: ["winter"], appearance: "Pale blue petals with a frost-like sheen; the root remains warm.", properties: ["cools internal heat", "stabilizes fevered Qi"], uses: ["cooling pills", "meridian calming"], cautions: "Overuse can suppress circulation and cause numbness.", lore: "Traditionally gathered before sunrise from water that has not frozen." },
  { id: "moon-herb", name: "Moon Herb", rarity: "uncommon", category: "medicinal", habitats: ["mountain", "forest"], seasons: ["spring", "autumn"], appearance: "Silver-veined leaves that reflect faint light after dusk.", properties: ["supports sleep", "eases spiritual fatigue"], uses: ["restorative tea", "calming incense"], cautions: "Its effects weaken when dried in direct sunlight.", lore: "Hermits leave the first leaf untouched as an offering to the mountain." },
  { id: "ember-root", name: "Ember Root", rarity: "uncommon", category: "catalyst", habitats: ["mountain", "grassland"], seasons: ["summer"], appearance: "Rust-red root with warm fibers and a peppery scent.", properties: ["warms the body", "supports stamina"], uses: ["warming pills", "forging temperants"], cautions: "Can aggravate fever and internal heat.", lore: "Miners once carried a sliver to keep their hands warm underground." },
  { id: "ghost-bamboo-shoot", name: "Ghost Bamboo Shoot", rarity: "rare", category: "medicinal", habitats: ["forest", "cave"], seasons: ["spring"], appearance: "A translucent shoot found where bamboo roots cross old stone.", properties: ["clears mild toxins", "sharpens sensory focus"], uses: ["antidotes", "perception tonics"], cautions: "Must be prepared fresh; cooked too long it becomes inert.", lore: "It grows only where the forest floor has never heard an axe." },
  { id: "blood-moss", name: "Blood Moss", rarity: "uncommon", category: "toxic", habitats: ["cave", "wetland"], seasons: ["autumn", "winter"], appearance: "Dark crimson moss that clings to mineral-rich stone.", properties: ["potent blood thinner", "irritates open wounds"], uses: ["poisons", "carefully measured clot remedies"], cautions: "Dangerous without a physician's preparation.", lore: "Old battlefield caves are said to grow it after years of rain." },
  { id: "thunder-reed", name: "Thunder Reed", rarity: "rare", category: "catalyst", habitats: ["riverbank", "wetland"], seasons: ["summer"], appearance: "Hollow reed with a faint vibration when storms approach.", properties: ["conducts Qi", "amplifies shock techniques"], uses: ["lightning talismans", "weapon tempering"], cautions: "Never harvest during an active storm.", lore: "Its hollow stem was used by early formation scholars as a tuning instrument." },
  { id: "jade-heart-ginseng", name: "Jade-Heart Ginseng", rarity: "epic", category: "spiritual", habitats: ["mountain", "forest"], seasons: ["autumn"], appearance: "Green-white root shaped like a closed hand; faintly warm to touch.", properties: ["restores depleted Qi", "supports recovery after breakthroughs"], uses: ["high-grade Qi pills", "foundation recovery"], cautions: "A full root can overwhelm an unprepared dantian.", lore: "A mature specimen is believed to require decades of undisturbed growth." },
  { id: "nine-leaf-soul-lotus", name: "Nine-Leaf Soul Lotus", rarity: "mythic", category: "spiritual", habitats: ["hidden-wetland", "sealed-cave"], seasons: ["winter"], appearance: "Nine translucent leaves surrounding a dark, mirror-like seed.", properties: ["reveals damaged meridians", "anchors a fading soul pulse"], uses: ["the Last Pulse treatment", "Heavenly Doctor initiation"], cautions: "The lotus must be offered willingly; forcibly taking it destroys its medicinal core.", lore: "Only one is said to bloom in a generation, beneath water that reflects no moon." },
  { id: "ashen-silk-fern", name: "Ashen Silk Fern", rarity: "rare", category: "medicinal", habitats: ["mountain", "cave"], seasons: ["winter", "spring"], appearance: "Fine grey fronds that fold like silk when touched.", properties: ["reduces inflammation", "binds damaged tissue"], uses: ["wound salves", "bandages"], cautions: "Spoils rapidly in humid storage.", lore: "Used by northern escorts to treat frost-burn and rope injuries." },
  { id: "laughing-dew", name: "Laughing Dew", rarity: "epic", category: "toxic", habitats: ["grassland", "wetland"], seasons: ["summer", "autumn"], appearance: "Amber droplets on low leaves; the scent is sweet but metallic.", properties: ["induces disorientation", "masks other toxins"], uses: ["antidote research", "poison detection"], cautions: "Never taste or inhale concentrated vapor.", lore: "Alchemists prize it because it exposes counterfeit antidotes." },
  { id: "stone-vein-lichen", name: "Stone-Vein Lichen", rarity: "uncommon", category: "catalyst", habitats: ["mountain", "cave"], seasons: ["all"], appearance: "Flat copper-green patches threaded through cracks in stone.", properties: ["binds mineral powder", "improves pill stability"], uses: ["pill refinement", "ink and seal preparation"], cautions: "Harvest only loose edges to avoid killing the colony.", lore: "Mine workers use it to mark stable rock seams." },
  { id: "white-fox-orchid", name: "White Fox Orchid", rarity: "legendary", category: "spiritual", habitats: ["hidden-grove", "forest"], seasons: ["spring"], appearance: "White petals with a fox-tail curve and a single red spot at the center.", properties: ["calms hostile beasts", "sharpens spiritual perception"], uses: ["beast-bonding incense", "rare perception elixirs"], cautions: "Picking the flower before its pollination cycle prevents it from returning.", lore: "A white fox is said to guard the only known grove." },
] as const satisfies readonly HerbDefinition[];

export const SECRET_QUEST_CHAINS = [
  {
    id: "the-last-pulse", title: "The Last Pulse", rarity: "legendary", giverNpcId: "shen-yue", hiddenRewardId: "heavenly-doctor",
    reveal: "A physician's secret appears only after the player notices a diagnosis error and returns to the ruined pavilion at night.",
    stages: [
      { id: "pulse-1", title: "A Diagnosis Reversed", giverNpcId: "herbalist", requirements: [{ kind: "flag", id: "noticed-false-diagnosis" }], objective: "Bring Mei the patient's discarded prescription and ask why the pulse record is wrong." },
      { id: "pulse-2", title: "The Physician in Exile", giverNpcId: "shen-yue", requirements: [{ kind: "quest", id: "pulse-1" }, { kind: "flag", id: "visited-white-crane-ruins-at-night" }], objective: "Earn Shen Yue's trust by treating a stranger without asking their name." },
      { id: "pulse-3", title: "Nine Leaves, One Breath", giverNpcId: "shen-yue", requirements: [{ kind: "quest", id: "pulse-2" }, { kind: "herb-knowledge", herbId: "nine-leaf-soul-lotus" }], objective: "Find the Nine-Leaf Soul Lotus and obtain it without harming its habitat." },
      { id: "pulse-4", title: "The Last Pulse", giverNpcId: "shen-yue", requirements: [{ kind: "quest", id: "pulse-3" }, { kind: "npc-trust", npcId: "shen-yue", minimum: 90 }, { kind: "flag", id: "refused-the-imperial-seal" }], objective: "Restore a dying martial artist's meridians and refuse the court's reward." },
    ],
  },
  {
    id: "the-sword-without-a-name", title: "The Sword Without a Name", rarity: "legendary", giverNpcId: "mu-qing", hiddenRewardId: "sword-saint",
    reveal: "The chain begins when the player returns a broken sword to its maker instead of selling it.",
    stages: [
      { id: "sword-1", title: "A Blade Returned", giverNpcId: "qiao-forgemaster", requirements: [{ kind: "flag", id: "returned-broken-sword" }], objective: "Find the maker mark and return the broken blade to Qiao Tiehan." },
      { id: "sword-2", title: "The Hermit's Hearing", giverNpcId: "mu-qing", requirements: [{ kind: "quest", id: "sword-1" }, { kind: "flag", id: "visited-nameless-ridge-at-dawn" }], objective: "Meet Mu Qing and complete his trial without drawing your weapon first." },
      { id: "sword-3", title: "Three Cuts Unmade", giverNpcId: "mu-qing", requirements: [{ kind: "quest", id: "sword-2" }, { kind: "realm", minimumRealmId: "martial-saint" }], objective: "Resolve three duels by disarming opponents rather than killing them." },
      { id: "sword-4", title: "One Thought, One Sword", giverNpcId: "mu-qing", requirements: [{ kind: "quest", id: "sword-3" }, { kind: "npc-trust", npcId: "mu-qing", minimum: 90 }, { kind: "flag", id: "sheath-the-sword-at-dawn" }], objective: "Protect the ridge through one night, then sheath the sword at dawn." },
    ],
  },
] as const;

export const WORLD_BACKGROUND_ART = [
  { id: "willowbank-village", title: "Willowbank Village", asset: "/assets/scenes/willowbank-village.webp", usage: "World landing and village exploration", style: "Chinese ink landscape with warm muted color" },
  { id: "bamboo-forest", title: "Whispering Bamboo Forest", asset: "/assets/scenes/whispering-bamboo-forest.webp", usage: "Exploration and gathering", style: "Layered ink bamboo, atmospheric depth" },
  { id: "azure-mountain", title: "Azure Mountain Sect", asset: "/assets/scenes/azure-mountain-sect.webp", usage: "Sect halls and training", style: "Monumental ink-painted mountain architecture" },
  { id: "moon-shrine", title: "Ruined Moon Shrine", asset: "/assets/scenes/ruined-moon-shrine.webp", usage: "Mystery and hidden quest scenes", style: "Moonlit ink wash, broken stone and old pines" },
  { id: "misty-herb-valley", title: "Misty Herb Valley", asset: "/assets/scenes/misty-herb-valley.webp", usage: "Herb gathering and ecology", style: "Mist, wetland and fine botanical detail" },
  { id: "black-snow-monastery", title: "Black Snow Monastery", asset: "/assets/scenes/black-snow-monastery.webp", usage: "Northern Marches campaign", style: "Cold monochrome ink landscape" },
  { id: "nameless-sword-ridge", title: "Nameless Sword Ridge", asset: "/assets/scenes/nameless-sword-ridge.webp", usage: "Sword Saint quest chain", style: "High cliff, wind-swept pines and pale sky" },
  { id: "white-crane-ruins", title: "White Crane Pavilion Ruins", asset: "/assets/scenes/white-crane-ruins.webp", usage: "Heavenly Doctor quest chain", style: "Abandoned medicinal pavilion in soft ink wash" },
] as const;

export function evaluateUnlockRequirements(
  requirements: readonly UnlockRequirement[],
  profile: PlayerContentProfile,
): boolean {
  return requirements.every((requirement) => {
    switch (requirement.kind) {
      case "flag": return profile.flags.includes(requirement.id);
      case "quest": return profile.completedQuests.includes(requirement.id);
      case "npc-trust": return (profile.npcTrust[requirement.npcId] ?? 0) >= requirement.minimum;
      case "skill": return (profile.skills[requirement.skillId] ?? 0) >= requirement.minimum;
      case "realm": {
        const current = CULTIVATION_REALMS.find((realm) => realm.id === profile.realmId);
        const minimum = CULTIVATION_REALMS.find((realm) => realm.id === requirement.minimumRealmId);
        return Boolean(current && minimum && current.order >= minimum.order);
      }
      case "faction-reputation": return (profile.factionReputation[requirement.factionId] ?? 0) >= requirement.minimum;
      case "herb-knowledge": return profile.knownHerbs.includes(requirement.herbId);
    }
  });
}

export function getAvailableClasses(profile: PlayerContentProfile): PlayerClassDefinition[] {
  return PLAYER_CLASSES.filter((definition) => evaluateUnlockRequirements(definition.unlock, profile));
}

export function getAvailableProfessions(profile: PlayerContentProfile): ProfessionDefinition[] {
  return PROFESSIONS.filter((definition) => evaluateUnlockRequirements(definition.unlock, profile));
}

export function getNextCultivationRealm(realmId: string) {
  const current = CULTIVATION_REALMS.findIndex((realm) => realm.id === realmId);
  return current >= 0 ? CULTIVATION_REALMS[current + 1] ?? null : null;
}
