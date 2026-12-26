import { defaultCharacterParts, restoreCharacterParts, type CharacterPartSlot, type CharacterParts } from "./character-assets";
import { CULTIVATION_REALMS, FACTIONS, HERB_CODEX, PLAYER_CLASSES, PROFESSIONS, SECTS, type PlayerClassId, type ProfessionId } from "./player-content";
import { combineRollModes, proficiencyBonus, resolveDeathSavingThrow, resolveSavingThrow, resolveSkillCheck, type Skill as TabletopSkill, type RollMode } from "./tabletop-rules";
import { createInitialLivingWorldState, restoreLivingWorldState, type LivingActorSeed, type LivingWorldState } from "./living-world";
import { calculateCombatArmorClass, resolveInitiative, resolveWeaponStrike, WEAPON_PROFILES } from "./combat-system";
import { regionOneFamilyLinks, regionOnePeople } from "./npc-society";
import { applyNpcExperience, createNpcLearningState, restoreNpcLearningState, transmitNpcKnowledge, type NpcExperience, type NpcKnowledge, type NpcLearningState } from "./npc-learning";
import { DEFAULT_PLAYER_AGE_YEARS, GAME_MINUTES_PER_YEAR, getCharacterAgeYears, getLifeStage, type LifeStage } from "./character-lifecycle";

export type Place="village"|"forest"|"valley"|"sect"|"shrine"|"market"|"river-town"|"mountain-pass"|"abandoned-mine"|"hidden-grove";
export type Item="herb"|"spiritGrass"|"ore"|"wood"|"healingPill"|"qiPill";
export type EquipmentId="wooden-sword"|"iron-sword"|"bamboo-spear"|"iron-staff"|"traveler-vest"|"iron-vest"|"leather-coat"|"scale-vest";
export type QuestId="herbalist-supply"|"herbalist-brew"|"disciple-training"|"sect-duel"|"shrine-survey"|"shrine-inscription";
export type QuestProgress={accepted:boolean;progress:number;claimed:boolean};
export type OriginId="village-born"|"sect-disciple"|"wandering-orphan";
export type MartialPathId="iron-body"|"swift-step"|"balanced-sword";
export type SkillId="swordsmanship"|"unarmed"|"footwork"|"polearms"|"staff"|"herbalism"|"cultivation"|"perception"|"social";
export type SkillProgress={level:number;xp:number};
export type SkillSet=Record<SkillId,SkillProgress>;
export type StartingAttributes=Record<Attribute,number>;
export type ManualId="rising-spear-manual"|"iron-guard-manual"|"silent-step-manual";
export type WorldPhase="morning"|"afternoon"|"evening"|"night";
export type WorldEventRecord={id:string;day:number;hour:number;minute:number;place:Place;title:string;text:string};
export type NpcId="herbalist"|"grandmother"|"lin"|"gatekeeper"|"outer-disciple"|"instructor"|"market-trader"|"caravan-scout"|"mine-foreman"|"grove-hermit"|"shen-yue"|"mu-qing"|"qiao-forgemaster"|"abbess-lian"|"black-veil-envoy";
export type FactionId="willowbank"|"azure-sect"|"merchant-guild"|"bamboo-bandits"|"moon-shrine"|"independent";
export type TerritoryState={controller:FactionId;pressure:number;stability:number;contested:boolean;lastShiftDay:number};
export type NpcState={affinity:number;trust:number;hunger:number;fatigue:number;mood:number;memories:string[];lastInteractionDay:number;learning:NpcLearningState};
export type AppearanceSlot="outfit"|"hair"|"accessory"|"weapon"|"title"|"emote";
export type AppearanceState={equipped:Record<AppearanceSlot,string>;unlocked:string[];parts:CharacterParts};
export type CosmeticDefinition={slot:AppearanceSlot;name:string;description:string;price:number;tone:string;accent:string};
export const cosmeticCatalog:Record<string,CosmeticDefinition>={
"outfit-wanderer":{slot:"outfit",name:"Road-worn Wanderer",description:"Layered travel robes in weathered earth tones.",price:0,tone:"#78634d",accent:"#c2a16b"},
"outfit-scholar":{slot:"outfit",name:"Quiet Scholar",description:"A clean scholar's robe with restrained trim.",price:0,tone:"#394e55",accent:"#9cb8b2"},
"outfit-azure":{slot:"outfit",name:"Azure Disciple",description:"Formal mountain-sect robes with a deep blue sash.",price:80,tone:"#314a72",accent:"#a7c5db"},
"outfit-moon":{slot:"outfit",name:"Moonlit Pilgrim",description:"Pale ceremonial layers inspired by the ruined shrine.",price:100,tone:"#b6b6aa",accent:"#d5c58b"},
"outfit-river":{slot:"outfit",name:"River Merchant",description:"A practical coat finished with river-red stitching.",price:80,tone:"#76504a",accent:"#d4a26f"},
"hair-topknot":{slot:"hair",name:"Topknot",description:"A traditional tied martial hairstyle.",price:0,tone:"#211a16",accent:"#c2a16b"},
"hair-loose":{slot:"hair",name:"Loose Scholar",description:"Long hair tied back loosely.",price:0,tone:"#211a16",accent:"#9cb8b2"},
"hair-braid":{slot:"hair",name:"Warrior Braid",description:"A practical braid for long journeys.",price:45,tone:"#211a16",accent:"#c2a16b"},
"hair-long":{slot:"hair",name:"Long Flowing Hair",description:"An untied style worn by wandering cultivators.",price:45,tone:"#211a16",accent:"#d5c58b"},
"accessory-none":{slot:"accessory",name:"No accessory",description:"A simple, unadorned appearance.",price:0,tone:"#78634d",accent:"#c2a16b"},
"accessory-straw-hat":{slot:"accessory",name:"Travel Straw Hat",description:"A woven hat for sun and rain.",price:0,tone:"#8b754e",accent:"#d4bd96"},
"accessory-jade":{slot:"accessory",name:"Jade Pendant",description:"A small green jade pendant.",price:50,tone:"#668d78",accent:"#c1ddbb"},
"accessory-beads":{slot:"accessory",name:"Prayer Beads",description:"Dark wooden beads carried from a mountain shrine.",price:50,tone:"#5b4030",accent:"#d5c58b"},
"weapon-steel":{slot:"weapon",name:"Plain Steel",description:"A restrained, practical weapon finish.",price:0,tone:"#9da6a8",accent:"#d8e0dd"},
"weapon-jade":{slot:"weapon",name:"Jade Inlay",description:"A subtle jade detail along the weapon fittings.",price:0,tone:"#6c9c83",accent:"#c2d9b7"},
"weapon-black-iron":{slot:"weapon",name:"Black Iron",description:"A darkened finish with a muted edge.",price:75,tone:"#30383d",accent:"#a4a9a5"},
"weapon-moon-silver":{slot:"weapon",name:"Moon Silver",description:"A pale finish with a cool silver sheen.",price:100,tone:"#aab7c4",accent:"#e1e5df"},
"title-wanderer":{slot:"title",name:"Wanderer",description:"A traveler without a fixed allegiance.",price:0,tone:"#c2a16b",accent:"#e8d8b7"},
"title-bamboo-sentinel":{slot:"title",name:"Bamboo Sentinel",description:"A protector recognized in the eastern wilds.",price:60,tone:"#899875",accent:"#c1d2a6"},
"title-azure-guest":{slot:"title",name:"Guest of Azure",description:"A respected visitor to the mountain sect.",price:80,tone:"#7e9fca",accent:"#c7d9ed"},
"title-moon-scholar":{slot:"title",name:"Moon Scholar",description:"A student of the shrine's forgotten inscription.",price:90,tone:"#b7b6a8",accent:"#e5d9a6"},
"emote-bow":{slot:"emote",name:"Respectful Bow",description:"A formal greeting.",price:0,tone:"#c2a16b",accent:"#e8d8b7"},
"emote-meditate":{slot:"emote",name:"Meditation",description:"A quiet cultivation pose.",price:0,tone:"#899875",accent:"#c1d2a6"},
"emote-salute":{slot:"emote",name:"Martial Salute",description:"A disciplined martial greeting.",price:40,tone:"#7e9fca",accent:"#c7d9ed"},
"emote-cheer":{slot:"emote",name:"Quiet Triumph",description:"A restrained celebration.",price:40,tone:"#b7b6a8",accent:"#e5d9a6"}
};
export function freshAppearance():AppearanceState{return {equipped:{outfit:"outfit-wanderer",hair:"hair-topknot",accessory:"accessory-none",weapon:"weapon-steel",title:"title-wanderer",emote:"emote-bow"},unlocked:["outfit-wanderer","outfit-scholar","hair-topknot","hair-loose","accessory-none","accessory-straw-hat","weapon-steel","weapon-jade","title-wanderer","emote-bow","emote-meditate"],parts:defaultCharacterParts()};}
export function restoreAppearance(raw?:Partial<AppearanceState>):AppearanceState{const base=freshAppearance(),unlocked=Array.isArray(raw?.unlocked)?[...new Set([...base.unlocked,...raw.unlocked.filter(id=>Object.hasOwn(cosmeticCatalog,id))])]:base.unlocked,equipped={...base.equipped};for(const slot of Object.keys(equipped) as AppearanceSlot[]){const id=raw?.equipped?.[slot];if(typeof id==="string"&&unlocked.includes(id)&&cosmeticCatalog[id]?.slot===slot)equipped[slot]=id;}return {equipped,unlocked,parts:restoreCharacterParts(raw?.parts)};}
export function purchaseCosmetic(s:Save,id:string){const item=cosmeticCatalog[id];if(!item)return {save:s,message:"That cosmetic is unavailable.",ok:false};if(s.appearance.unlocked.includes(id))return {save:s,message:"You already own this cosmetic.",ok:false};if(s.coins<item.price)return {save:s,message:"Not enough coins for this cosmetic.",ok:false};const n=structuredClone(s);n.coins-=item.price;n.appearance.unlocked.push(id);return {save:record(n,"Cosmetic acquired",item.name+" added to your wardrobe."),message:item.name+" added to your wardrobe.",ok:true};}
const cosmeticRasterBindings: Record<string, Partial<Record<CharacterPartSlot, string>>> = {
  "outfit-wanderer": { outfit: "outfit-ivory" },
  "outfit-scholar": { outfit: "outfit-charcoal" },
  "outfit-azure": { outfit: "outfit-azure" },
  "outfit-moon": { outfit: "outfit-moon" },
  "outfit-river": { outfit: "outfit-river" },
  "hair-topknot": { hair: "hair-topknot" },
  "hair-loose": { hair: "hair-long" },
  "hair-braid": { hair: "hair-braid" },
  "hair-long": { hair: "hair-long" },
  "accessory-none": { accessory: "accessory-none", headwear: "headwear-none" },
  "accessory-straw-hat": { accessory: "accessory-none", headwear: "headwear-hat" },
  "accessory-jade": { accessory: "accessory-jade", headwear: "headwear-none" },
  "accessory-beads": { accessory: "accessory-beads", headwear: "headwear-none" },
  "weapon-steel": { weapon: "weapon-straight-sword" },
  "weapon-jade": { weapon: "weapon-jade-sword" },
  "weapon-black-iron": { weapon: "weapon-black-iron-sword" },
  "weapon-moon-silver": { weapon: "weapon-moon-silver-sword" },
};

export function equipCosmetic(s:Save,id:string){const item=cosmeticCatalog[id];if(!item)return {save:s,message:"That cosmetic is unavailable.",ok:false};if(!s.appearance.unlocked.includes(id))return {save:s,message:"Unlock this cosmetic before equipping it.",ok:false};if(s.appearance.equipped[item.slot]===id)return {save:s,message:"That cosmetic is already equipped.",ok:false};const n=structuredClone(s);n.appearance.equipped[item.slot]=id;for(const [slot,partId] of Object.entries(cosmeticRasterBindings[id]??{})){n.appearance.parts[slot as CharacterPartSlot]=partId;}return {save:record(n,"Appearance changed",item.name+" equipped. Appearance changes do not affect combat statistics."),message:item.name+" equipped. Combat statistics are unchanged.",ok:true};}
export type Save={version:19;journalSequence:number;birthGameMinute:number;lifeStage:LifeStage;livingWorld:LivingWorldState;classId:PlayerClassId;professionIds:ProfessionId[];professionProgress:Record<string,number>;sectId:string|null;sectRank:string|null;factionId:string;factionReputation:Record<string,number>;cultivationRealmId:string;cultivationStage:number;knownHerbs:string[];appearance:AppearanceState;name:string;territories:Record<Place,TerritoryState>;npcStates:Record<NpcId,NpcState>;factionStanding:Record<FactionId,number>;hour:number;minute:number;worldEvents:WorldEventRecord[];eventKeys:string[];manuals:ManualId[];origin:OriginId;martialPath:MartialPathId;skills:SkillSet;place:Place;day:number;level:number;strength:number;agility:number;constitution:number;perception:number;spirit:number;charisma:number;realm:string;cultivation:number;qi:number;health:number;stamina:number;coins:number;reputation:number;inventory:Record<Item,number>;flags:string[];relations:Record<string,number>;progress:Record<string,string>;completed:string[];journal:{id:string;day:number;title:string;text:string;place?:Place;hour?:number;minute?:number}[];seed:number;combat:CombatState|null;trainingSessions:number;techniques:string[];activeTechnique:string;quests:Record<QuestId,QuestProgress>;weapon:EquipmentId;armor:EquipmentId;ownedEquipment:EquipmentId[];equipmentDurability:Record<EquipmentId,number>};
export type ConditionId="bleeding"|"poison"|"crippled"|"exposed";
export type ConditionEffect={id:ConditionId;remaining:number;damage:number;attackPenalty:number;defensePenalty:number};
export type CombatEnemyState={id:string;name:string;health:number;maxHealth:number;attack:number;defense:number;initiative:number;initiativeRoll:number;initiativeModifier:number;distanceFt:number;reactionAvailable:boolean};
export type CombatState={enemy:string;enemyHealth:number;enemyMaxHealth:number;enemyAttack:number;enemyDefense:number;guarding:boolean;round:number;playerEffects:ConditionEffect[];initiativeOrder?:string[];initiativeRolls?:{id:string;initiative:number;roll:number;modifier:number}[];playerInitiative?:number;enemyInitiative?:number;deathSaves?:{successes:number;failures:number;status:"dying"|"stable"|"dead"|"conscious"};distanceFt?:number;movementRemaining?:number;enemyReactionAvailable?:boolean;enemies?:CombatEnemyState[];targetId?:string;}
export const KEY="jianghu-local-save-v1"; export const SAVE_KEY=KEY;
export const places:Record<Place,{name:string;region:string;description:string;links:Place[];resources:Item[]}>={
village:{name:"Kaifeng (Dongjing / Bianjing)",region:"Eastern Capital · Henan",description:"The Northern Song capital on the North China Plain. Its outer city, inner city and Imperial City form three nested defensive enclosures.",links:["forest","market","river-town"],resources:["wood"]},
forest:{name:"Zhongmu County",region:"Kaifeng Prefecture · Henan",description:"An agricultural county on the western approaches to Kaifeng, on the historic corridor between the capital and Zhengzhou.",links:["village","valley","shrine","abandoned-mine"],resources:["herb","wood"]},
valley:{name:"Zhengzhou Prefecture",region:"Henan",description:"A prefectural centre west of Kaifeng, connected to the capital by established roads across the central plains.",links:["forest","shrine","sect","abandoned-mine"],resources:["herb","spiritGrass"]},
sect:{name:"Shaolin Monastery · Dengfeng",region:"Songshan · Henan",description:"The historic Buddhist monastery at the foot of Mount Song, within Dengfeng County. This is a real religious institution, not a fictional martial sect.",links:["valley","mountain-pass","shrine"],resources:[]},
shrine:{name:"Longmen Grottoes · Luoyang",region:"Western Capital · Henan",description:"The Longmen cave-temple complex on the Yi River south of Luoyang, near the Northern Song Western Capital.",links:["forest","valley","sect","abandoned-mine","mountain-pass"],resources:["spiritGrass"]},
market:{name:"Daming Prefecture",region:"Northern Capital · Hebei",description:"The Northern Song northern capital and a major military-administrative centre on the northern plain.",links:["village"],resources:["ore"]},
"river-town":{name:"Chenliu County",region:"Kaifeng Prefecture · Henan",description:"A historic county southeast of Kaifeng, situated along routes connecting the capital with the Huai River region.",links:["village","hidden-grove"],resources:["wood","herb"]},
"mountain-pass":{name:"Mount Song (Songshan)",region:"Dengfeng · Henan",description:"The central peak complex of the Five Sacred Mountains, south of Luoyang and near Dengfeng and Shaolin Monastery.",links:["sect","shrine","abandoned-mine"],resources:["herb"]},
"abandoned-mine":{name:"Gongyi County",region:"Henan",description:"A county west of Zhengzhou and east of Luoyang, along the transport corridor through the central Henan hills.",links:["forest","valley","shrine","mountain-pass"],resources:["ore","wood"]},
"hidden-grove":{name:"Yingtian Prefecture (Nanjing)",region:"Southern Capital · Henan",description:"The Northern Song Southern Capital, centred on present-day Shangqiu, southeast of Kaifeng.",links:["river-town"],resources:["herb","spiritGrass"]}
};
export type ChoiceOutcome={detail:string;next:string|null;flags?:string[];coins?:number;rep?:number;qi?:number;relation?:[string,number];items?:Partial<Record<Item,number>>;territory?:[Place,number];faction?:[FactionId,number]};
export type StoryChoiceCheck={skill:TabletopSkill;difficultyClass:number;mode?:RollMode;advantageFlags?:string[];disadvantageFlags?:string[];success:ChoiceOutcome;failure:ChoiceOutcome};
export type Choice=ChoiceOutcome&{id:string;label:string;check?:StoryChoiceCheck};
const physicalCheckSkills: TabletopSkill[] = ["acrobatics", "athletics", "sleight-of-hand", "stealth", "survival"];
/** The game, not the player, determines roll mode from authored preparation and current condition. */
export function resolveStoryCheckMode(save: Save, check: StoryChoiceCheck): RollMode {
  const sources: RollMode[] = [check.mode ?? "normal"];
  if (check.advantageFlags?.some(flag => save.flags.includes(flag))) sources.push("advantage");
  if (check.disadvantageFlags?.some(flag => save.flags.includes(flag))) sources.push("disadvantage");
  if (physicalCheckSkills.includes(check.skill)) {
    const stats = deriveStats(save);
    if (save.stamina <= Math.floor(stats.maxStamina * 0.25)) sources.push("disadvantage");
    if (save.health <= Math.floor(stats.maxHealth * 0.25)) sources.push("disadvantage");
  }
  return combineRollModes(sources);
}

export type StoryDecisionResult={save:Save;message:string;ok:boolean;roll?:number;dice?:{faces:20;value:number}[];mode?:RollMode;modifier?:number;total?:number;difficulty?:number;success?:boolean;critical?:"none"|"natural-20"|"natural-1";skill?:TabletopSkill};
export type Node={id:string;title:string;text:string;choices:Choice[];requiredPlace?:Place};
export type Story={id:string;title:string;tag:string;description:string;place:Place;nodes:Node[];externalEntryNodes?:string[];requiresFlags?:string[];requiresAnyFlags?:string[];requiresCompleted?:string[];prerequisiteText?:string};
export const stories:Story[]=[
{id:"herbalist",title:"The Missing Herbalist",tag:"Village mystery",description:"A young herbalist vanished while collecting medicine beyond the bamboo forest. Find out why Lin Zhaoyu left the safe paths, and decide what courage should cost.",place:"village",externalEntryNodes:["loss"],nodes:[
{id:"start",title:"An Empty Herbal Stall",text:"Mei Qinglan's herb baskets sit untouched. Lin Zhaoyu, her apprentice, went into the bamboo forest to gather moon-herb bulbs after hearing that the village stores were running low. His grandmother says he had promised to stay on the marked paths. She is angry with him, but more frightened than she lets on.",requiredPlace:"village",choices:[{id:"ask",label:"Ask Lin Yueqin about Lin’s last route",detail:"Hear where Lin Zhaoyu went and how he marked the lower bamboo path.",next:"trail",flags:["heard-grandmother","heard-woodcutter"],relation:["grandmother",5]},{id:"search",label:"Search the forest at once",detail:"Do not lose more time. You will have to read the trail yourself.",next:"trail",flags:["searched-without-rumour"]},{id:"leave",label:"Promise to keep watch",detail:"Stay in the village. The search remains unresolved.",next:null,rep:1}]},
{id:"trail",title:"Tracks in the Bamboo",text:"The trail enters a low bamboo hollow where moon-herb grows between the roots. A medicine pouch lies torn in the mud. Heavy hoof marks cross Lin Zhaoyu's footprints; the ground nearby has been churned where a boar was feeding among the exposed bulbs.",requiredPlace:"forest",choices:[{id:"careful",label:"Read the tracks carefully",detail:"Survival check · DC 12. A clean reading should lead to Lin Zhaoyu without disturbing the animal.",next:"shrine",check:{skill:"survival",difficultyClass:12,advantageFlags:["heard-grandmother","heard-woodcutter"],disadvantageFlags:["searched-without-rumour"],success:{next:"shrine",detail:"You separate Lin Zhaoyu's footprints from the boar's tracks and find the narrow path to the shrine.",flags:["found-pouch","read-boar-trail"]},failure:{next:"trail-lost",detail:"The hoof marks have crushed the softer prints. You lose the trail before reaching the shrine.",flags:["trail-lost"],rep:-1}}},{id:"rush",label:"Follow the freshest footprints",detail:"Reach the shrine quickly, but risk approaching the animal without understanding its route.",next:"shrine",qi:5,flags:["trail-rushed"]}]},
{id:"trail-lost",title:"The Red Thread",text:"The hoof marks have swallowed the trail. When you stop and listen, you notice a short length of red thread tied to a low bamboo branch. Lin Zhaoyu used such knots to mark turns when collecting plants with Mei Qinglan.",requiredPlace:"forest",choices:[{id:"follow-thread",label:"Search for the next red knot",detail:"Perception check · DC 10. Find Lin Zhaoyu's marker trail through the hollow.",next:"shrine",check:{skill:"perception",difficultyClass:10,success:{next:"shrine",detail:"You find two more knots and follow them toward the ruined shrine.",flags:["found-red-thread"]},failure:{next:"retreated",detail:"The thread ends at a flooded cut in the hillside. You cannot cross safely and return to Willowbank to regroup.",flags:["thread-trail-failed"],rep:-1}}}]},
{id:"shrine",title:"Beneath the Broken Eaves",text:"Lin Zhaoyu is sheltering beneath the ruined shrine. His ankle is swollen. A massive boar roots through the moon-herb bulbs spilled from his basket. One tusk is dark as old iron, split and scarred by years of stone. Its tracks match the prints in the bamboo hollow. It is defending a long-established feeding ground; it has not followed you here for a personal vendetta. Lin admits he wanted to bring home enough rare herbs for Mei Qinglan to trust him with harder work.",requiredPlace:"shrine",choices:[{id:"rescue",label:"Draw the beast away from Lin",detail:"Athletics check · DC 12. Create an opening before the beast notices Lin’s movement.",next:"boss",check:{skill:"athletics",difficultyClass:12,success:{next:"boss",detail:"You strike the stone beside the beast and pull its attention away. Its iron tusks gouge the shrine steps as it turns toward you.",flags:["boar-king-opening"]},failure:{next:"retreated",detail:"The beast reads your movement and charges. You and Lin fall back beneath the broken eaves before you can draw it away.",flags:["boar-held-shrine","boar-king-alert"]}}},{id:"treat",label:"Bind Lin’s ankle before facing it",detail:"Medicine check · DC 10. Spend one healing herb to prepare Lin to move once the path is clear.",next:"ending-treated",check:{skill:"medicine",difficultyClass:10,success:{next:"ending-treated",detail:"You clean the wound and bind the ankle. Lin can move, but the beast still blocks the path.",items:{herb:-1},rep:4,flags:["treated-lin","lin-treated"]},failure:{next:"ending-wounded",detail:"The bandage holds poorly. Lin can stand, but every step hurts. The beast still blocks the path.",items:{herb:-1},rep:1,flags:["lin-treatment-failed"]}}},{id:"passage",label:"Lead Lin through the drainage passage",detail:"Survival check · DC 14. Wait for the beast to turn toward the spilled herbs and guide Lin through the old side passage. This may save him without killing the animal.",next:"ending-safe",check:{skill:"survival",difficultyClass:14,success:{next:"ending-safe",detail:"You wait for the boar to turn, then guide Lin through the narrow drainage passage. He is safe; the Boar King remains alive in its feeding territory.",flags:["lin-rescued","boar-evaded","lin-escaped-side-passage"]},failure:{next:"retreated",detail:"The drainage passage has collapsed farther in than the old survey suggested. The noise draws the boar back. You withdraw before Lin is trampled.",flags:["boar-king-alert","lin-passage-failed"]}}},{id:"retreat",label:"Withdraw and seek help",detail:"Return to Willowbank and prepare to try again. Lin remains injured; the world continues while you are away.",next:"retreated",rep:-1}]},
{id:"ending-treated",title:"A Bandage Before the Battle",text:"Lin tightens the bandage and tests his weight against the stone. He can stand, though he cannot run. Beyond the broken eaves, the Iron-Tusk Boar King scrapes its tusks against the shrine steps. The path home remains blocked.",requiredPlace:"shrine",choices:[{id:"engage",label:"Face the Iron-Tusk Boar King",detail:"Roll initiative. Use your D20 actions, movement, guard, and techniques to open the path.",next:"boss",flags:["boar-king-opening"]}]},
{id:"ending-wounded",title:"An Unsteady Stand",text:"The binding slips as Lin tries to rise. You tighten it as best you can. He can move slowly, but he will need protection. The Iron-Tusk Boar King still guards the way out.",requiredPlace:"shrine",choices:[{id:"engage",label:"Face the Iron-Tusk Boar King",detail:"Roll initiative. Keep Lin behind the shrine pillars while you draw the beast away.",next:"boss",flags:["boar-king-alert"]}]},
{id:"boss",title:"The Iron-Tusk Boar King",text:"The beast is holding its feeding hollow, not guarding a treasure or serving a human master. Its iron-dark tusk is scarred from forcing roots and breaking stone. You have seen it once; this is the same animal that left the tracks in the bamboo. You can fight it, retreat and return, or use the drainage passage if Lin can move. Wounds and position persist between encounters.",requiredPlace:"shrine",choices:[{id:"engage",label:"Fight the Iron-Tusk Boar King",detail:"D20 encounter · Initiative decides who acts first. Its remaining health persists if you withdraw.",next:"boss",flags:["boss-engaged"]},{id:"withdraw",label:"Fall back beneath the broken eaves",detail:"Withdraw to Willowbank. Lin remains exposed and the Boar King remains in the world.",next:"retreated",flags:["boar-king-alert"]},{id:"escort",label:"Escort Lin home",detail:"Only possible after the beast is defeated or Lin has escaped through the side passage.",next:"ending-safe"}]},
{id:"ending-safe",title:"The Road Home",text:"You return to Willowbank with Lin Zhaoyu leaning on your shoulder. His ankle is bound and his face is pale but steady. If you defeated the Boar King, its body remains beneath the shrine eaves. If you used the drainage passage, the animal remains alive in its territory. Lin is home; the village must now live with whatever danger remains.",requiredPlace:"village",choices:[{id:"close",label:"Let Lin tell them what happened",detail:"Bring the apprentice home and complete the rescue.",next:null,flags:["lin-told-truth","lin-rescued"]}]},
{id:"loss",title:"The Red Thread Cut Short",text:"Lin Zhaoyu did not survive the time or danger at the shrine. His death is permanent in this world; restarting the story cannot bring him back. Mei Qinglan and Lin Yueqin deserve the truth. The Boar King remains alive unless the Chronicle records otherwise.",requiredPlace:"village",choices:[{id:"report",label:"Tell Mei and Lin Yueqin what happened",detail:"Report the death and let his family decide how to remember him.",next:null,rep:-2,flags:["lin-death-reported"]}]},
{id:"retreated",title:"A Promise Unfulfilled",text:"You return to Willowbank without Lin Zhaoyu. The Boar King may still be near the shrine. Lin's injuries continue to worsen while he remains there. Mei Qinglan prepares a bandage kit; Lin Yueqin asks you to return before the trail goes cold.",requiredPlace:"village",choices:[{id:"retry",label:"Prepare and try again",detail:"The rescue remains open. Return before Lin's injuries become fatal.",next:"start"}]}
]},
{id:"azure",title:"An Invitation to Azure Mountain",tag:"Sect politics",description:"A sect attendant is seeking promising outsiders willing to demonstrate discipline and resolve.",place:"sect",nodes:[
{id:"gate",title:"At the Mountain Gate",text:"The gatekeeper studies your stance and asks why an unaffiliated wanderer seeks entry. The outer court values discipline over bravado.",choices:[{id:"trial",label:"Request a fair trial",detail:"Show humility and ask to be tested.",next:"forms",rep:3,relation:["gatekeeper",5]},{id:"duel",label:"Challenge an outer disciple",detail:"Let your confidence speak first.",next:"duel",flags:["challenged-disciple"]},{id:"leave",label:"Decline the invitation",detail:"Return when better prepared.",next:null}]},
{id:"forms",title:"The Three Forms",text:"An instructor demonstrates three basic forms. Repeat them without losing your balance or breath.",choices:[{id:"patient",label:"Practice patiently",detail:"Learn through repetition.",next:"accepted",qi:15,rep:10,flags:["azure-recognized"]},{id:"adapt",label:"Adapt the forms",detail:"Rely on instinct. Acrobatics check · DC 12.",next:"noticed",check:{skill:"acrobatics",difficultyClass:12,success:{next:"accepted",detail:"Your footwork settles into the instructor’s rhythm. You reproduce the forms cleanly and earn recognition.",qi:15,rep:10,flags:["azure-recognized"]},failure:{next:"noticed",detail:"You adapt before your balance is ready. The instructor notices your instinct, but asks you to master the foundation before advancing.",qi:3,rep:2,flags:["azure-noticed"]}}}]},
{id:"duel",title:"A Test of Composure",text:"The outer disciple accepts your challenge. The instructor watches whether you can stop when the point is made.",choices:[{id:"yield",label:"Yield when outmatched",detail:"Show restraint.",next:"noticed",rep:4,relation:["outer-disciple",8]},{id:"press",label:"Keep pressing",detail:"Risk injury to prove resolve.",next:"noticed",qi:10,rep:-2}]},
{id:"accepted",title:"A Place in the Outer Court",text:"The instructor records your name. You are not yet a disciple, but the outer court will allow you to train here.",choices:[{id:"close",label:"Record the recognition",detail:"Close this chapter.",next:null}]},
{id:"noticed",title:"A Name Remembered",text:"You have not earned a place in the sect, but your name is known among the outer disciples.",choices:[{id:"close",label:"Return to the Jianghu",detail:"Close this chapter.",next:null}]}
]},
{id:"moon",title:"The Moon Shrine Inscription",tag:"Forgotten history",description:"A trader claims the ruined shrine contains an inscription older than the current sects.",place:"market",nodes:[
{id:"rumor",title:"A Trader's Rumor",text:"A trader shows you a rubbing of an old moon-shaped seal. The original inscription lies inside the ruined shrine.",choices:[{id:"buy",label:"Buy the rubbing for 10 coins",detail:"Pay for a useful lead.",next:"inscription",coins:-10,flags:["owns-rubbing"]},{id:"memorize",label:"Memorize the seal",detail:"Study without paying.",next:"inscription",flags:["memorized-seal"]},{id:"ignore",label:"Ignore the rumor",detail:"Leave the trader.",next:null}]},
{id:"inscription",title:"Words Beneath the Moss",text:"The shrine wall describes the breath of the mountain and a method of gathering Qi without exhausting the body.",choices:[{id:"study",label:"Study the inscription",detail:"Understand the technique.",next:"discovery",qi:20,flags:["studied-inscription"]},{id:"copy",label:"Copy the inscription",detail:"Preserve the text.",next:"discovery",items:{spiritGrass:1},flags:["copied-inscription"]}]},
{id:"discovery",title:"The Mountain's Breath",text:"You recognize a pattern: the mountain's energy follows the rhythm of a calm breath. The discovery changes how you understand cultivation.",choices:[{id:"close",label:"Record the discovery",detail:"Close this chapter.",next:null,qi:10,rep:2}]}
]},
{id:"river-toll",title:"The Toll at Riverbend",tag:"Trade and intrigue",description:"A caravan scout has heard that false toll collectors are bleeding the river crossing.",place:"river-town",requiresFlags:["heard-rumor:caravan-scout"],prerequisiteText:"Ask Lu Rui'an for the river-road rumor first.",nodes:[
{id:"arrival",title:"A Ledger Without a Seal",text:"Lu Rui'an shows you a ledger bearing the wrong provincial seal. The toll collectors are using it to divert coin from the ferry houses.",choices:[{id:"pay",label:"Pay the demanded toll",detail:"Avoid a fight and keep the caravan moving.",next:"ledger",coins:-8,rep:-1,relation:["caravan-scout",3],flags:["river-toll-paid"]},{id:"investigate",label:"Follow the false ledger",detail:"Trace the money to its source.",next:"ambush",flags:["tracked-river-road"],rep:2},{id:"negotiate",label:"Negotiate with the ferry crews",detail:"Build trust before confronting the collectors.",next:"ledger",relation:["caravan-scout",6],flags:["river-compact"]}]},
{id:"ledger",title:"The Ferry House Account",text:"The ferry crews reveal that a local official has been paying the collectors to keep the crossing unsafe.",choices:[{id:"expose",label:"Expose the arrangement",detail:"Return the evidence to the town council.",next:"ending",rep:7,coins:18,flags:["river-trade-secured"],territory:["river-town",-15],faction:["merchant-guild",3]},{id:"destroy",label:"Destroy the false ledger",detail:"End the scheme quietly.",next:"ending",rep:3,flags:["river-ledger-burned"],territory:["river-town",-5]}]},
{id:"ambush",title:"The Broken Ferry Chain",text:"The collectors try to stop you at the chain bridge. Lu Rui'an's scouts close the road behind them.",choices:[{id:"fight",label:"Defeat the toll gang",detail:"Protect the crossing by force.",next:"ending",coins:22,rep:5,flags:["river-bandits-defeated"],territory:["river-town",-12],faction:["merchant-guild",2]},{id:"retreat",label:"Withdraw to the ferry house",detail:"Keep the evidence and avoid casualties.",next:"ending",rep:-1,flags:["river-road-abandoned"],territory:["river-town",8]}]},
{id:"ending",title:"A Crossing Restored",text:"The ferry crews reopen the crossing under a shared ledger. Lu Rui'an promises to remember who stood with the town.",choices:[{id:"close",label:"Record the restored crossing",detail:"Close this chapter.",next:null,relation:["caravan-scout",8],flags:["river-crossing-restored"]}]}
]},
{id:"silent-vein",title:"The Silent Vein",tag:"Mountain mystery",description:"A retired foreman believes the abandoned mine hides a dangerous Qi vein beneath its lower gallery.",place:"abandoned-mine",requiresAnyFlags:["studied-inscription","copied-inscription"],prerequisiteText:"Study or copy the Moon Shrine inscription to understand the mine's resonance.",nodes:[
{id:"entry",title:"The Hollow Gallery",text:"Qiao Shide leads you to a sealed shaft. The pulse below is strong enough to fracture the supports, but it may also feed the surrounding land.",choices:[{id:"stabilize",label:"Stabilize the Qi vein",detail:"Use what you learned from the shrine.",next:"ending",qi:18,rep:6,flags:["mine-stabilized"],territory:["abandoned-mine",-18],faction:["azure-sect",2],relation:["mine-foreman",8]},{id:"extract",label:"Extract the iron seam",detail:"Take the ore before the shaft collapses.",next:"ending",coins:15,items:{ore:2},flags:["mine-exploited"],territory:["abandoned-mine",15],faction:["independent",2],relation:["mine-foreman",-4]},{id:"seal",label:"Seal the lower gallery",detail:"Prevent anyone from disturbing the vein.",next:"ending",rep:3,flags:["mine-sealed"],territory:["abandoned-mine",-10]}]},
{id:"ending",title:"A Quiet Mountain",text:"The mine falls quiet. Qiao Shide marks the entrance with a warning that will outlast the next season.",choices:[{id:"close",label:"Record the mine's fate",detail:"Close this chapter.",next:null}]}
]},
{id:"hermits-promise",title:"A Hermit's Promise",tag:"Cultivation and trust",description:"A reclusive cultivator waits in Stillwater Grove for someone who understands the old moon inscription.",place:"hidden-grove",requiresAnyFlags:["moonlight-inscription-clue","studied-inscription","copied-inscription"],prerequisiteText:"Find the moonlight clue at the shrine or study its inscription first.",nodes:[
{id:"meeting",title:"The Stillwater Pool",text:"The hermit asks you to breathe with the pool rather than against it. The lesson is not about power, but restraint.",choices:[{id:"listen",label:"Follow the still breath",detail:"Learn a safer way to circulate Qi.",next:"ending",qi:24,rep:4,flags:["hermit-taught-breath"],relation:["grove-hermit",12],territory:["hidden-grove",-8]},{id:"share",label:"Offer spirit grass",detail:"Share a rare ingredient in exchange for guidance.",next:"ending",items:{spiritGrass:-1},rep:8,flags:["grove-pact"],relation:["grove-hermit",8],faction:["independent",2],territory:["hidden-grove",-12]},{id:"challenge",label:"Demand a trial",detail:"Prove your resolve before accepting instruction.",next:"trial",rep:-1,flags:["hermit-trial"]}]},
{id:"trial",title:"A Test of Patience",text:"The hermit asks you to hold a stance while the water settles. You learn that restraint can be a form of strength.",choices:[{id:"accept",label:"Accept the lesson",detail:"Set aside pride and listen.",next:"ending",qi:12,flags:["hermit-taught-breath"],relation:["grove-hermit",6]},{id:"leave",label:"Leave the grove",detail:"Return when ready.",next:null,rep:-2}]},
{id:"ending",title:"The Pool Remembers",text:"The hermit returns to silence. The grove feels less distant than before.",choices:[{id:"close",label:"Record the promise",detail:"Close this chapter.",next:null}]}
]},
{id:"willowbank-aftermath",title:"Willowbank Aftermath",tag:"Living-world consequence",description:"A hostile event reached Willowbank. This aftermath follows the residents and consequences recorded in the living world, not a predetermined casualty sequence.",place:"village",requiresFlags:["world-quest-branch:herbalist:willowbank-attacked"],prerequisiteText:"A hostile settlement event must have been recorded before this story becomes available.",nodes:[
{id:"start",title:"After the Incident",text:"A hostile event reached Willowbank. Residents are comparing accounts, checking on neighbours and learning who was injured, who left, and who did not return. No two households experienced the same thing. The Chronicle records the actual losses and departures in this save. Your next choices will shape how the community responds.",requiredPlace:"village",choices:[
{id:"witness",label:"Hear the survivors",detail:"Collect accounts of the attack and learn which paths remain safe.",next:"witness",flags:["willowbank-witnesses"]},
{id:"search",label:"Search for missing residents",detail:"Follow signs left by people who left the settlement or could not be accounted for.",next:"trail",flags:["searching-for-mei"]},
{id:"aid",label:"Organize aid for the injured",detail:"Help the residents secure medicine, food and shelter before nightfall.",next:"aid",flags:["willowbank-aid"]}
]},
{id:"witness",title:"Residents' Accounts",text:"The accounts differ. Some residents describe the first warning; others remember helping neighbours reach safety or seeking shelter themselves. Record what each witness actually saw before rumours turn separate memories into a single story.",requiredPlace:"village",choices:[
{id:"record",label:"Record the witness accounts",detail:"Preserve what the survivors know before their memories diverge.",next:"aid",flags:["willowbank-witnesses-recorded"]},
{id:"search",label:"Search beyond the settlement",detail:"Use the witnesses' accounts to look for people who left or became separated.",next:"trail",flags:["searching-for-mei"]}
]},
{id:"aid",title:"A Village That Must Continue",text:"The surviving residents gather at the well. The village needs medicine, food and a defensible eastern gate. Your help cannot undo the attack, but it can change who survives the next night.",requiredPlace:"village",choices:[
{id:"supplies",label:"Distribute supplies and medicine",detail:"Spend time organizing relief for the injured and displaced.",next:"ending",rep:3,flags:["willowbank-aid-complete"]},
{id:"defenses",label:"Prepare the eastern gate",detail:"Help the residents reinforce the damaged entrance.",next:"ending",flags:["willowbank-defenses-prepared"]}
]},
{id:"trail",title:"The Search Beyond Willowbank",text:"The path beyond Willowbank holds scattered signs of hurried movement. Some may belong to residents who fled; others may be older tracks. Look for reliable evidence before deciding who is missing and where they went.",requiredPlace:"forest",choices:[
{id:"follow",label:"Read the broken trail",detail:"Survival check · DC 12. Follow the signs before rain erases them.",next:"trail-lost",check:{skill:"survival",difficultyClass:12,success:{next:"mei-found",detail:"You find Mei Qinglan in a bamboo hollow.",flags:["mei-trail-found"]},failure:{next:"trail-lost",detail:"The trail fades before you can locate Mei Qinglan.",flags:["mei-trail-lost"]}}},
{id:"return",label:"Return to Willowbank",detail:"Bring what you have learned back to the survivors.",next:"witness"}
]},
{id:"trail-lost",title:"The Trail Goes Cold",text:"The tracks cross a stream and vanish among the roots. You have not found the person you were looking for. The search is not over; you need another route or another witness.",requiredPlace:"forest",choices:[
{id:"retry",label:"Search a wider area",detail:"Make another careful Survival check · DC 14.",next:"ending",check:{skill:"survival",difficultyClass:14,success:{next:"mei-found",detail:"A second trail leads you to Mei Qinglan."},failure:{next:"ending",detail:"The trail is lost. You return to Willowbank without finding Mei.",flags:["mei-search-failed"]}}},
{id:"return",label:"Return to the village",detail:"Ask the survivors for another lead.",next:"witness"}
]},
{id:"mei-found",title:"A Missing Resident",text:"You find someone who left Willowbank after the incident. The person is exhausted but alive. Their reasons for leaving are their own; the question now is whether they are ready to return to the community.",requiredPlace:"forest",choices:[
{id:"bring-back",label:"Help the resident return",detail:"Help the person return to Willowbank and reconnect with the community.",next:"ending",flags:["mei-returned"]},
{id:"leave-search",label:"Respect the decision to remain away",detail:"Respect the resident's decision. They remain away from village life for now.",next:"ending",flags:["mei-left-search"]}
]},
{id:"ending",title:"A Different Future",text:"Willowbank begins the work of living with what happened. The Chronicle keeps the names, injuries, departures and losses that actually occurred. The next story must grow from those world facts rather than from a fixed scene.",requiredPlace:"village",choices:[
{id:"close",label:"Record this chapter",detail:"Close the aftermath story and keep its consequences in the Chronicle.",next:null,flags:["aftermath-recorded"]}
]}
]}

];

export function fresh(name="Wandering Disciple"):Save {
  const livingWorld=createInitialLivingWorldState(0,initialLivingActorSeeds());
  const birthGameMinute=livingWorld.worldMinute-DEFAULT_PLAYER_AGE_YEARS*GAME_MINUTES_PER_YEAR;
  return {version:19,journalSequence:1,birthGameMinute,lifeStage:getLifeStage(getCharacterAgeYears(birthGameMinute,livingWorld.worldMinute)),livingWorld,classId:"sword-disciple",professionIds:["herbalist"],professionProgress:{herbalist:1},sectId:null,sectRank:null,factionId:"independent",factionReputation:{"justice-alliance":0,"heavenly-demon":0,"merchant-guild":0,"black-banner":0,"moon-court":0,"independent":0},cultivationRealmId:"third-rate-warrior",cultivationStage:1,knownHerbs:[],appearance:freshAppearance(),territories:freshTerritories(),npcStates:freshNpcStates(),factionStanding:freshFactionStanding(),hour:8,minute:0,worldEvents:[],eventKeys:[],manuals:[],equipmentDurability:freshDurability(["wooden-sword","traveler-vest"]),origin:"wandering-orphan",martialPath:"balanced-sword",skills:freshSkills(),name:name.trim().slice(0,24)||"Wandering Disciple",place:"village",day:1,level:1,strength:5,agility:5,constitution:5,perception:5,spirit:5,charisma:5,realm:"Mortal",cultivation:0,qi:20,health:100,stamina:100,coins:30,reputation:0,inventory:{herb:2,spiritGrass:0,ore:0,wood:0,healingPill:0,qiPill:0},flags:[],relations:{},progress:{},completed:[],journal:[{id:"arrival",day:1,title:"A New Journey",text:"You arrive at Willowbank Village with little more than your belongings and the desire to make a name in the Jianghu."}],seed:739391,combat:null,trainingSessions:0,techniques:["Basic Stance"],activeTechnique:"Basic Stance",weapon:"wooden-sword",armor:"traveler-vest",ownedEquipment:["wooden-sword","traveler-vest"],quests:{"herbalist-supply":{accepted:false,progress:0,claimed:false},"herbalist-brew":{accepted:false,progress:0,claimed:false},"disciple-training":{accepted:false,progress:0,claimed:false},"sect-duel":{accepted:false,progress:0,claimed:false},"shrine-survey":{accepted:false,progress:0,claimed:false},"shrine-inscription":{accepted:false,progress:0,claimed:false}}};
}
export const originCatalog:Record<OriginId,{name:string;description:string;modifiers:Partial<StartingAttributes>}>={
"village-born":{name:"Village-born",description:"Raised among ordinary people; resilient and socially grounded.",modifiers:{constitution:1,charisma:-1}},
"sect-disciple":{name:"Former Sect Disciple",description:"Trained under strict rules before leaving the mountain.",modifiers:{spirit:1,perception:-1}},
"wandering-orphan":{name:"Wandering Orphan",description:"Learned to survive alone on dangerous roads.",modifiers:{agility:1,strength:-1}}
};
export const martialPathCatalog:Record<MartialPathId,{name:string;description:string;techniques:string[];activeTechnique:string}>={
"iron-body":{name:"Iron Body",description:"A close-range path built around force and decisive strikes.",techniques:["Basic Stance","Iron Palm"],activeTechnique:"Iron Palm"},
"swift-step":{name:"Swift Step",description:"A mobile path focused on footwork, evasion, and measured openings.",techniques:["Basic Stance","Flowing Step"],activeTechnique:"Flowing Step"},
"balanced-sword":{name:"Balanced Sword",description:"A measured foundation with room to develop any weapon discipline.",techniques:["Basic Stance"],activeTechnique:"Basic Stance"}
};
export const skillCatalog:Record<SkillId,{name:string;description:string}>={
swordsmanship:{name:"Swordsmanship",description:"Accuracy and control with bladed weapons."},
unarmed:{name:"Unarmed Combat",description:"Striking power and close-range technique."},
footwork:{name:"Footwork",description:"Movement, evasion, and defensive positioning."},
polearms:{name:"Polearm Mastery",description:"Reach, leverage, and control with spears."},
staff:{name:"Staff Mastery",description:"Blunt-weapon handling, balance, and control."},
herbalism:{name:"Herbalism",description:"Foraging knowledge and medicine preparation."},
cultivation:{name:"Cultivation",description:"Efficiency in refining and circulating Qi."},
perception:{name:"Perception",description:"Noticing trails, details, and hidden dangers."},
social:{name:"Social Insight",description:"Reading people and navigating relationships."}
};
export function freshDurability(owned:EquipmentId[]):Record<EquipmentId,number>{const values:Record<EquipmentId,number>={"wooden-sword":0,"iron-sword":0,"bamboo-spear":0,"iron-staff":0,"traveler-vest":0,"iron-vest":0,"leather-coat":0,"scale-vest":0};for(const id of owned)values[id]=100;return values;}
export function freshSkills():SkillSet{return {swordsmanship:{level:0,xp:0},unarmed:{level:0,xp:0},footwork:{level:0,xp:0},polearms:{level:0,xp:0},staff:{level:0,xp:0},herbalism:{level:0,xp:0},cultivation:{level:0,xp:0},perception:{level:0,xp:0},social:{level:0,xp:0}};}
export function nextSkillXp(level:number):number{return 100+Math.max(0,level)*50;}
function progressSkill(s:Save,skill:SkillId,amount:number):number{if(!Number.isInteger(amount)||amount<=0)return 0;const progress=s.skills[skill];if(progress.level>=10)return 0;progress.xp+=amount;let gained=0;while(progress.level<10&&progress.xp>=nextSkillXp(progress.level)){progress.xp-=nextSkillXp(progress.level);progress.level++;gained++;}if(progress.level>=10)progress.xp=0;return gained;}
export function awardSkillXp(s:Save,skill:SkillId,amount:number){if(!skillCatalog[skill]||!Number.isInteger(amount)||amount<=0)return {save:s,message:"Skill XP award must be a positive whole number.",ok:false,levelsGained:0};const n=structuredClone(s),levelsGained=progressSkill(n,skill,amount);const label=skillCatalog[skill].name;const message=levelsGained?label+" reached level "+n.skills[skill].level+".":label+" gained "+amount+" XP.";return {save:record(n,"Skill progress",message),message,ok:true,levelsGained};}
export const ATTRIBUTE_POINT_BUDGET=6;
export function createCharacter(input:{name:string;origin:OriginId;martialPath:MartialPathId;attributes:StartingAttributes;classId?:PlayerClassId;professionIds?:ProfessionId[];sectId?:string|null;factionId?:string}):{save:Save;message:string;ok:boolean}{
const name=input.name.trim();
if(!name||name.length>24)return {save:fresh(),message:"Enter a character name between 1 and 24 characters.",ok:false};
const values=Object.values(input.attributes);
if(values.some(value=>!Number.isInteger(value)||value<0||value>3)||values.reduce((sum,value)=>sum+value,0)!==ATTRIBUTE_POINT_BUDGET)return {save:fresh(name),message:"Allocate exactly 6 attribute points. Each attribute can receive 0 to 3 points.",ok:false};
const n=fresh(name),origin=originCatalog[input.origin],path=martialPathCatalog[input.martialPath];
const selectedClassId=input.classId??(input.martialPath==="iron-body"?"iron-body":"sword-disciple");
const selectedProfessionIds=input.professionIds??["herbalist"];
const selectedSectId=input.sectId??null;
const selectedFactionId=input.factionId??"independent";
const selectedClass=PLAYER_CLASSES.find(item=>item.id===selectedClassId);
const validProfessions=selectedProfessionIds.length>0&&selectedProfessionIds.every(id=>PROFESSIONS.some(item=>item.id===id&&item.unlock.length===0))&&new Set(selectedProfessionIds).size===selectedProfessionIds.length;
const validSect=selectedSectId===null||(selectedSectId==="azure-mountain"&&input.origin==="sect-disciple");
const validFaction=["justice-alliance","heavenly-demon","merchant-guild","independent"].includes(selectedFactionId);
if(!origin||!path||!selectedClass||selectedClass.unlock.length>0||!validProfessions||!validSect||!validFaction)return {save:fresh(name),message:"Choose a valid starting class, profession, sect and faction for this background.",ok:false};
for(const attribute of Object.keys(input.attributes) as Attribute[])n[attribute]=5+input.attributes[attribute]+(origin.modifiers[attribute]??0);
const derived=deriveStats(n);n.health=derived.maxHealth;n.stamina=derived.maxStamina;n.qi=Math.min(20,derived.maxQi);
n.origin=input.origin;n.martialPath=input.martialPath;n.classId=selectedClassId;n.professionIds=[...selectedProfessionIds];n.professionProgress=Object.fromEntries(selectedProfessionIds.map(id=>[id,1]));n.sectId=selectedSectId;n.sectRank=selectedSectId?"Outer Disciple":null;n.factionId=selectedFactionId;if(input.martialPath==="iron-body")n.skills.unarmed.level=1;else if(input.martialPath==="swift-step")n.skills.footwork.level=1;else n.skills.swordsmanship.level=1;n.techniques=[...path.techniques];n.activeTechnique=path.activeTechnique;
n.journal=[{id:"arrival",day:1,title:"A New Journey",text:`You arrive in Willowbank Village as a ${origin.name.toLowerCase()} following the ${path.name} path.`}];
return {save:n,message:`Character created: ${n.name}.`,ok:true};
}
export function restore(raw:string|null):Save|null {
  try {
    if(!raw)return null;
    const s=JSON.parse(raw) as Omit<Save,"version">&{version:number};
    if(!Number.isSafeInteger(s.version)||s.version<1||s.version>19||!places[s.place]||typeof s.name!=="string")return null;

    const defaults=fresh(s.name);
    const restoredWorld=restoreLivingWorldState(s.livingWorld,initialLivingActorSeeds());
    const day=Number.isSafeInteger(s.day)&&s.day>=1?s.day:defaults.day;
    const hour=Number.isSafeInteger(s.hour)?((s.hour%24)+24)%24:defaults.hour;
    const minute=Number.isSafeInteger(s.minute)?((s.minute%60)+60)%60:defaults.minute;
    const savedClockMinute=(day-1)*1440+hour*60+minute;
    const validSavedClockMinute=Number.isSafeInteger(savedClockMinute)&&savedClockMinute>=0;
    const canonicalWorldMinute=restoredWorld.lastRealTimeMs===0&&validSavedClockMinute
      ?savedClockMinute
      :restoredWorld.worldMinute;
    const livingWorld=restoredWorld.lastRealTimeMs===0&&validSavedClockMinute
      ?{...restoredWorld,worldMinute:canonicalWorldMinute}
      :restoredWorld;
    const hasPersistedBirth=s.version>=18&&Number.isSafeInteger(s.birthGameMinute)&&s.birthGameMinute<=canonicalWorldMinute;
    const birthGameMinute=hasPersistedBirth
      ?s.birthGameMinute
      :canonicalWorldMinute-DEFAULT_PLAYER_AGE_YEARS*GAME_MINUTES_PER_YEAR;
    const ageYears=getCharacterAgeYears(birthGameMinute,canonicalWorldMinute);

    return {
      ...defaults,
      ...s,
      version:19,
      journalSequence:Math.max(Array.isArray(s.journal)?s.journal.length+1:1,Number.isSafeInteger(s.journalSequence)&&s.journalSequence>=1?s.journalSequence:1),
      birthGameMinute,
      lifeStage:getLifeStage(ageYears),
      livingWorld,
      day:Math.floor(canonicalWorldMinute/1440)+1,
      hour:Math.floor((canonicalWorldMinute%1440)/60),
      minute:canonicalWorldMinute%60,
      classId:PLAYER_CLASSES.some(item=>item.id===s.classId)?s.classId:"sword-disciple",
      professionIds:Array.isArray(s.professionIds)?s.professionIds.filter((id):id is ProfessionId=>PROFESSIONS.some(item=>item.id===id)):["herbalist"],
      professionProgress:{...(s.professionProgress??{})},
      sectId:SECTS.some(item=>item.id===s.sectId)?s.sectId:null,
      sectRank:typeof s.sectRank==="string"?s.sectRank:null,
      factionId:FACTIONS.some(item=>item.id===s.factionId)?s.factionId:"independent",
      factionReputation:{...defaults.factionReputation,...s.factionReputation},
      cultivationRealmId:CULTIVATION_REALMS.some(item=>item.id===s.cultivationRealmId)?s.cultivationRealmId:"third-rate-warrior",
      cultivationStage:Number.isSafeInteger(s.cultivationStage)?Math.max(1,Math.min(9,s.cultivationStage)):1,
      knownHerbs:Array.isArray(s.knownHerbs)?s.knownHerbs.filter((id):id is string=>HERB_CODEX.some(item=>item.id===id)):[],
      appearance:restoreAppearance(s.appearance),
      territories:restoreTerritories(s.territories),
      npcStates:restoreNpcStates(s),
      factionStanding:{...freshFactionStanding(),...s.factionStanding},
      worldEvents:Array.isArray(s.worldEvents)?s.worldEvents.slice(-100):[],
      eventKeys:Array.isArray(s.eventKeys)?s.eventKeys.slice(-500):[],
      manuals:Array.isArray(s.manuals)?s.manuals:[],
      equipmentDurability:{...freshDurability(s.ownedEquipment??["wooden-sword","traveler-vest"]),...s.equipmentDurability},
      skills:{...freshSkills(),...s.skills},
      origin:(s as Save).origin??"wandering-orphan",
      martialPath:(s as Save).martialPath??"balanced-sword",
      combat:s.combat?{...s.combat,enemies:s.combat.enemies?.map(enemy=>({...enemy,distanceFt:Number.isFinite(enemy.distanceFt)?Math.max(0,enemy.distanceFt):5,reactionAvailable:enemy.reactionAvailable??true})),targetId:s.combat.targetId??s.combat.enemies?.[0]?.id,distanceFt:typeof s.combat.distanceFt==="number"?Math.max(0,s.combat.distanceFt):5,movementRemaining:typeof s.combat.movementRemaining==="number"?Math.max(0,Math.min(30,s.combat.movementRemaining)):30,enemyReactionAvailable:s.combat.enemyReactionAvailable??true,playerEffects:(s.combat.playerEffects??[]).map(effect=>({...conditionCatalog[effect.id as ConditionId],...effect}))}:null,
      quests:{...defaults.quests,...s.quests},
      weapon:s.weapon??"wooden-sword",
      armor:s.armor??"traveler-vest",
      ownedEquipment:s.ownedEquipment??["wooden-sword","traveler-vest"],
      strength:Number.isFinite(s.strength)?Math.max(1,Math.min(100,Math.trunc(s.strength))):defaults.strength,
      agility:Number.isFinite(s.agility)?Math.max(1,Math.min(100,Math.trunc(s.agility))):defaults.agility,
      constitution:Number.isFinite(s.constitution)?Math.max(1,Math.min(100,Math.trunc(s.constitution))):defaults.constitution,
      perception:Number.isFinite(s.perception)?Math.max(1,Math.min(100,Math.trunc(s.perception))):defaults.perception,
      spirit:Number.isFinite(s.spirit)?Math.max(1,Math.min(100,Math.trunc(s.spirit))):defaults.spirit,
      charisma:Number.isFinite(s.charisma)?Math.max(1,Math.min(100,Math.trunc(s.charisma))):defaults.charisma,
      coins:Number.isFinite(s.coins)?Math.max(0,Math.min(1_000_000_000,Math.trunc(s.coins))):defaults.coins,
      health:Number.isFinite(s.health)?Math.max(0,Math.min(80+Math.max(1,Math.min(100,Math.trunc(Number.isFinite(s.constitution)?s.constitution:defaults.constitution)))*4,Math.trunc(s.health))):defaults.health,
      inventory:{...defaults.inventory,...s.inventory},
      journal:Array.isArray(s.journal)?s.journal.slice(-200):[],
    };
  }catch{return null;}
}
function record(s:Save,title:string,text:string):Save{const journalSequence=Math.max(1,Number.isSafeInteger(s.journalSequence)?s.journalSequence: s.journal.length+1);return {...s,journalSequence:journalSequence+1,journal:[...s.journal,{id:`${s.day}-${journalSequence}-${s.seed}`,day:s.day,title,text,place:s.place,hour:s.hour,minute:s.minute}].slice(-200)};}
export function worldPhase(hour:number):WorldPhase{return hour>=5&&hour<11?"morning":hour>=11&&hour<17?"afternoon":hour>=17&&hour<21?"evening":"night";}
type NpcDefinition={name:string;role:string;faction:FactionId;home:Place;personality:string;schedule:Record<WorldPhase,Place|null>;afterFlag?:{flag:string;schedule:Record<WorldPhase,Place|null>}};
const schedule=(morning:Place|null,afternoon:Place|null,evening:Place|null,night:Place|null):Record<WorldPhase,Place|null>=>({morning,afternoon,evening,night});
export const npcCatalog:Record<NpcId,NpcDefinition>={
herbalist:{name:"Mei Qinglan",role:"Village healer",faction:"willowbank",home:"village",personality:"Patient, observant, and protective of local remedies.",schedule:schedule("village","village","market",null)},
grandmother:{name:"Lin Yueqin",role:"Village elder",faction:"willowbank",home:"village",personality:"Practical, warm, and wary of Jianghu trouble.",schedule:schedule("village","village","village",null)},
lin:{name:"Lin Zhaoyu",role:"Herbalist apprentice",faction:"willowbank",home:"village",personality:"Curious and eager to prove himself.",schedule:schedule("forest","forest",null,null),afterFlag:{flag:"lin-rescued",schedule:schedule("village","village","village",null)}},
"caravan-scout":{name:"Lu Rui'an",role:"River-road guide",faction:"merchant-guild",home:"river-town",personality:"Alert, pragmatic, and protective of the caravan route.",schedule:schedule("river-town","river-town","market",null)},
"mine-foreman":{name:"Qiao Shide",role:"Retired mine foreman",faction:"independent",home:"abandoned-mine",personality:"Cautious, stubborn, and knowledgeable about the mountain.",schedule:schedule("abandoned-mine","abandoned-mine","mountain-pass",null)},
"grove-hermit":{name:"Mo Cangshan",role:"Reclusive cultivator",faction:"independent",home:"hidden-grove",personality:"Quiet, perceptive, and unwilling to teach the impatient.",schedule:schedule("hidden-grove","valley","hidden-grove",null),afterFlag:{flag:"hermit-taught-breath",schedule:schedule("hidden-grove","hidden-grove","hidden-grove",null)}},
gatekeeper:{name:"Zhao Shouyi",role:"Sect gatekeeper",faction:"azure-sect",home:"sect",personality:"Disciplined, formal, and attentive to outsiders.",schedule:schedule("sect","sect","sect",null)},
"outer-disciple":{name:"Bai Cheng’an",role:"Martial student",faction:"azure-sect",home:"sect",personality:"Competitive but respectful of proven skill.",schedule:schedule("sect","sect","market",null)},
instructor:{name:"Han Zhengyuan",role:"Outer Court instructor",faction:"azure-sect",home:"sect",personality:"Measured, demanding, and committed to proper form.",schedule:schedule(null,"sect","sect",null)},
"market-trader":{name:"Guo Wenchang",role:"Traveling merchant",faction:"merchant-guild",home:"market",personality:"Shrewd, sociable, and always tracking prices.",schedule:schedule("market","market","market",null)},
"shen-yue":{name:"Shen Wenyue",role:"Disgraced physician",faction:"independent",home:"shrine",personality:"Cold, exacting, and unwilling to teach those who seek fame.",schedule:schedule(null,null,null,null),afterFlag:{flag:"visited-white-crane-ruins-at-night",schedule:schedule(null,null,"shrine",null)}},
"mu-qing":{name:"Mu Qingxuan",role:"Blind sword hermit",faction:"independent",home:"hidden-grove",personality:"Quiet, observant, and severe about needless violence.",schedule:schedule(null,null,null,null),afterFlag:{flag:"visited-nameless-ridge-at-dawn",schedule:schedule("hidden-grove",null,null,null)}},
"qiao-forgemaster":{name:"Qiao Tiehan",role:"Retired forgemaster",faction:"independent",home:"abandoned-mine",personality:"Gruff, loyal to craft, and suspicious of wealthy patrons.",schedule:schedule("abandoned-mine","abandoned-mine","mountain-pass",null)},
"abbess-lian":{name:"Lian Huizhen",role:"Moon Shrine keeper",faction:"moon-shrine",home:"shrine",personality:"Measured and protective of old records.",schedule:schedule(null,null,null,null),afterFlag:{flag:"decoded-moon-shrine-inscription",schedule:schedule(null,null,"shrine","shrine")}},
"black-veil-envoy":{name:"Yan Wusheng",role:"Heavenly Demon intermediary",faction:"independent",home:"mountain-pass",personality:"Courteous, dangerous, and interested in deeds rather than titles.",schedule:schedule(null,null,null,null),afterFlag:{flag:"heavenly-demon-recognition-40",schedule:schedule(null,"mountain-pass","mountain-pass",null)}}
};
export function freshNpcStates():Record<NpcId,NpcState>{return Object.fromEntries((Object.keys(npcCatalog) as NpcId[]).map(id=>[id,{affinity:0,trust:0,hunger:20,fatigue:10,mood:75,memories:[],lastInteractionDay:0,learning:createNpcLearningState()}])) as unknown as Record<NpcId,NpcState>;}
export const factionCatalog:Record<FactionId,{name:string;description:string;allies:FactionId[];rivals:FactionId[]}>={
willowbank:{name:"Willowbank Village",description:"A small riverside community that relies on trade and mutual protection.",allies:["merchant-guild"],rivals:["bamboo-bandits"]},
"azure-sect":{name:"Azure Mountain Sect",description:"A martial institution that guards its mountain territory and old teachings.",allies:[],rivals:["bamboo-bandits","moon-shrine"]},
"merchant-guild":{name:"South Gate Merchant Guild",description:"A loose network of traders and caravan houses.",allies:["willowbank"],rivals:["bamboo-bandits"]},
"bamboo-bandits":{name:"Bamboo Bandits",description:"A shifting band of raiders who exploit weak patrols.",allies:[],rivals:["willowbank","azure-sect","merchant-guild"]},
"moon-shrine":{name:"Moon Shrine Remnants",description:"A secretive remnant guarding the ruined shrine's hidden knowledge.",allies:[],rivals:["azure-sect","willowbank"]},
independent:{name:"Unaffiliated",description:"Wanderers and minor groups outside the major factions.",allies:[],rivals:[]}
};
export function freshFactionStanding():Record<FactionId,number>{return {willowbank:0,"azure-sect":0,"merchant-guild":0,"bamboo-bandits":0,"moon-shrine":0,independent:0};}
export function freshTerritories():Record<Place,TerritoryState>{return {village:{controller:"willowbank",pressure:10,stability:90,contested:false,lastShiftDay:0},forest:{controller:"willowbank",pressure:45,stability:55,contested:false,lastShiftDay:0},valley:{controller:"independent",pressure:20,stability:80,contested:false,lastShiftDay:0},sect:{controller:"azure-sect",pressure:5,stability:95,contested:false,lastShiftDay:0},shrine:{controller:"moon-shrine",pressure:55,stability:45,contested:false,lastShiftDay:0},market:{controller:"merchant-guild",pressure:10,stability:90,contested:false,lastShiftDay:0},"river-town":{controller:"merchant-guild",pressure:25,stability:75,contested:false,lastShiftDay:0},"mountain-pass":{controller:"azure-sect",pressure:20,stability:80,contested:false,lastShiftDay:0},"abandoned-mine":{controller:"independent",pressure:40,stability:60,contested:false,lastShiftDay:0},"hidden-grove":{controller:"moon-shrine",pressure:35,stability:65,contested:false,lastShiftDay:0}};}
export function restoreTerritories(raw?:Partial<Record<Place,Partial<TerritoryState>>>):Record<Place,TerritoryState>{const base=freshTerritories();for(const place of Object.keys(base) as Place[]){const saved=raw?.[place];if(saved){const pressure=Math.max(0,Math.min(100,saved.pressure??base[place].pressure));const controller=saved.controller&&Object.prototype.hasOwnProperty.call(factionCatalog,saved.controller)?saved.controller:base[place].controller;const lastShiftDay=typeof saved.lastShiftDay==="number"&&Number.isFinite(saved.lastShiftDay)?Math.max(0,Math.floor(saved.lastShiftDay)):base[place].lastShiftDay;base[place]={controller,pressure,stability:100-pressure,contested:pressure>=60,lastShiftDay};}}return base;}
function updateTerritoryState(s:Save,days:number){const baseRate:Record<Place,number>={village:-1,forest:3,valley:1,sect:-1,shrine:2,market:-1,"river-town":2,"mountain-pass":1,"abandoned-mine":3,"hidden-grove":1};for(const place of Object.keys(s.territories) as Place[]){const territory=s.territories[place];let rate=territory.controller==="bamboo-bandits"?-1:territory.controller==="azure-sect"&&place==="shrine"?-1:baseRate[place];if(place==="forest"&&s.flags.includes("tracked-forest-wildlife"))rate-=2;if(place==="village"&&s.flags.includes("lin-rescued"))rate-=1;if(place==="shrine"&&(s.flags.includes("studied-inscription")||s.flags.includes("copied-inscription")))rate-=2;if((s.factionStanding[territory.controller]??0)>=10)rate-=1;territory.pressure=Math.max(0,Math.min(100,territory.pressure+rate*days));territory.stability=Math.max(0,100-territory.pressure);territory.contested=territory.pressure>=60;let next:FactionId|null=null;if(place==="forest"&&territory.controller==="willowbank"&&territory.pressure>=80)next="bamboo-bandits";if(place==="shrine"&&territory.controller==="moon-shrine"&&territory.pressure>=85)next="azure-sect";if(place==="river-town"&&territory.controller==="merchant-guild"&&territory.pressure>=85)next="bamboo-bandits";if(place==="abandoned-mine"&&territory.controller==="independent"&&territory.pressure>=80)next="bamboo-bandits";if(place==="hidden-grove"&&territory.controller==="moon-shrine"&&territory.pressure>=80)next="independent";if(next){const previous=territory.controller;territory.controller=next;territory.pressure=55;territory.stability=45;territory.contested=true;territory.lastShiftDay=s.day;const event:WorldEventRecord={id:"territory-shift-"+place+"-"+s.day,day:s.day,hour:s.hour,minute:s.minute,place,title:"Territory changed hands",text:factionCatalog[next].name+" takes control of "+places[place].name+" after pressure overwhelms "+factionCatalog[previous].name+"."};s.worldEvents=[...s.worldEvents,event].slice(-100);s.journal=[...s.journal,{id:event.id+"-journal",day:s.day,title:event.title,text:event.text}].slice(-200);s.flags=[...new Set([...s.flags,"territory-shift:"+place+":"+next])];}}}
export function restoreNpcStates(s:{npcStates?:Partial<Record<NpcId,Partial<NpcState>>>;relations?:Record<string,number>}):Record<NpcId,NpcState>{const states=freshNpcStates();for(const id of Object.keys(npcCatalog) as NpcId[]){const previous=s.npcStates?.[id];states[id]={...states[id],...previous,memories:Array.isArray(previous?.memories)?previous.memories.slice(-100):[],learning:restoreNpcLearningState(previous?.learning)};}const aliases:Record<string,NpcId>={herbalist:"herbalist",grandmother:"grandmother",lin:"lin",gatekeeper:"gatekeeper","outer-disciple":"outer-disciple"};for(const [name,id] of Object.entries(aliases)){const affinity=s.relations?.[name];if(typeof affinity==="number")states[id].affinity=Math.max(states[id].affinity,Math.max(0,Math.min(100,affinity)));}return states;}
function npcSchedule(s:Save,id:NpcId):Record<WorldPhase,Place|null>{
  if(id==="lin"&&!s.flags.includes("lin-rescued"))return schedule(null,null,null,null);
  const opening=s.place==="village"&&(!s.progress.herbalist||s.progress.herbalist==="start");
  if(opening&&id==="grandmother")return schedule("village","village","village","village");
  if(opening&&id==="herbalist")return schedule("village","village","market",null);
  const npc=npcCatalog[id];
  return npc.afterFlag&&s.flags.includes(npc.afterFlag.flag)?npc.afterFlag.schedule:npc.schedule;
}
export function npcsAtLocation(s:Save,place:Place=s.place){
  const phase=worldPhase(s.hour);
  return (Object.entries(npcCatalog) as [NpcId,NpcDefinition][]).filter(([id])=>{
    const actor=s.livingWorld?.actors?.[id];
    const savedStatus=s.livingWorld?.npcStatus[id];
    if(savedStatus==="dead"||savedStatus==="missing")return false;
    if(actor&&actor.status!=="alive")return false;
    const scheduledLocation=npcSchedule(s,id)[phase];
    if(scheduledLocation===null)return false;
    if(!actor)return scheduledLocation===place;
    const afterFlag=npcCatalog[id].afterFlag;
    const overrideNeedsSync=!!afterFlag&&s.flags.includes(afterFlag.flag)&&scheduledLocation!==null&&actor.locationId!==scheduledLocation;
    const scheduleNeedsSync=actor.decisionIndex===0||overrideNeedsSync;
    if(scheduleNeedsSync)return scheduledLocation===place;
    return actor.present&&actor.locationId===place;
  }).map(([id,npc])=>({id,...npc,state:s.npcStates[id]}));
}
export type NpcIdentityField="name"|"occupation";
export function npcIdentityKnown(s:Save,id:NpcId,field:NpcIdentityField){return s.flags.includes(`npc-${field}-known:${id}`);}
function updateNpcNeeds(s:Save,minutes:number){const hungerGain=Math.floor(minutes/240),fatigueGain=Math.floor(minutes/180),recovery=Math.floor(minutes/240),phase=worldPhase(s.hour);for(const id of Object.keys(npcCatalog) as NpcId[]){const state=s.npcStates[id],working=npcSchedule(s,id)[phase]!==null;state.hunger=Math.min(100,state.hunger+hungerGain);state.fatigue=working?Math.min(100,state.fatigue+fatigueGain):Math.max(0,state.fatigue-recovery);state.mood=Math.max(0,Math.min(100,state.mood-hungerGain*2-(working?fatigueGain:0)+(working?0:recovery)));}}
export function interactWithNpc(s:Save,id:NpcId,interaction:"talk"|"rumor"){const npc=npcCatalog[id];if(!npcsAtLocation(s).some(person=>person.id===id))return {save:s,message:npc.name+" is not here right now.",ok:false};const n=structuredClone(s),state=n.npcStates[id],memoryKey=interaction+":"+n.day;if(state.memories.includes(memoryKey))return {save:s,message:"You have already "+(interaction==="talk"?"spoken with ":"asked ")+npc.name+" today.",ok:false};state.memories.push(memoryKey);state.lastInteractionDay=n.day;state.learning=applyNpcExperience(state.learning,{id:"player-interaction:"+id+":"+interaction+":"+n.day,day:n.day,kind:"interaction",outcome:"positive",intensity:1,tags:interaction==="talk"?["shared","observed"]:["observed"]});if(interaction==="talk"){state.affinity=Math.min(100,state.affinity+2);state.trust=Math.min(100,state.trust+1);state.mood=Math.min(100,state.mood+2);n.relations[id]=state.affinity;}else{n.flags=[...new Set([...n.flags,"heard-rumor:"+id])];state.affinity=Math.min(100,state.affinity+1);n.relations[id]=state.affinity;}n.factionStanding[npc.faction]=Math.min(100,n.factionStanding[npc.faction]+1);advanceWorldTime(n,15);const message=interaction==="talk"?"You speak with "+npc.name+".":"You ask "+npc.name+" for local rumors.";return {save:record(n,interaction==="talk"?"Conversation":"Rumor gathered",message),message,ok:true};}
export function recordNpcExperience(s:Save,id:NpcId,experience:NpcExperience){if(s.npcStates[id].learning.experienceIds.includes(experience.id))return {save:s,message:"That experience has already been recorded.",ok:false};const n=structuredClone(s);n.npcStates[id].learning=applyNpcExperience(n.npcStates[id].learning,experience);const message=n.npcStates[id].learning.experienceIds.includes(experience.id)?"Experience recorded for "+npcCatalog[id].name+".":"Experience already recorded.";return {save:record(n,"NPC experience",message),message,ok:true};}
export function teachNpcKnowledge(s:Save,id:NpcId,knowledge:Omit<NpcKnowledge,"learnedOnDay">){const experience:NpcExperience={id:"player-teaching:"+id+":"+knowledge.id+":"+s.day,day:s.day,kind:"teaching",outcome:"positive",intensity:1,tags:["studied","taught"],knowledge:{...knowledge,source:"player"}};return recordNpcExperience(s,id,experience);}
export function shareNpcKnowledge(s:Save,teacherId:NpcId,studentId:NpcId,knowledgeId:string){if(teacherId===studentId)return {save:s,message:"An NPC cannot teach themselves.",ok:false};const present=new Set(npcsAtLocation(s).map(person=>person.id));if(!present.has(teacherId)||!present.has(studentId))return {save:s,message:"Both NPCs must be present at the same location to share knowledge.",ok:false};const n=structuredClone(s);const learned=transmitNpcKnowledge(n.npcStates[studentId].learning,n.npcStates[teacherId].learning,knowledgeId,studentId,teacherId,s.day);if(learned===n.npcStates[studentId].learning)return {save:s,message:"The teacher does not know that information.",ok:false};n.npcStates[studentId].learning=learned;const message=npcCatalog[teacherId].name+" shared knowledge with "+npcCatalog[studentId].name+".";return {save:record(n,"NPC knowledge shared",message),message,ok:true};}
type WorldEventReward={coins?:number;qi?:number;cultivation?:number;reputation?:number;perception?:number;stamina?:number;items?:Partial<Record<Item,number>>;flags?:string[]};
export const worldEventCatalog:{id:string;title:string;place:Place;phase:WorldPhase;text:string;reward?:WorldEventReward}[]=[
{id:"village-morning-gossip",title:"Morning Rumors",place:"village",phase:"morning",text:"Villagers exchange news of travelers and distant sect activity.",reward:{reputation:1,flags:["heard-village-rumors"]}},
{id:"village-night-lanterns",title:"Lantern Watch",place:"village",phase:"night",text:"The night watch keeps the riverside paths safe. You recover a little stamina.",reward:{flags:["village-night-watch"],reputation:1,stamina:8}},
{id:"forest-morning-dew",title:"Dew on Bamboo",place:"forest",phase:"morning",text:"Fresh dew gathers on medicinal leaves. You collect a useful herb.",reward:{items:{herb:1}}},
{id:"forest-afternoon-tracks",title:"Fresh Tracks",place:"forest",phase:"afternoon",text:"A trail of heavy footprints crosses the undergrowth. You learn where wild creatures roam.",reward:{flags:["tracked-forest-wildlife"],perception:1} as WorldEventReward},
{id:"valley-morning-mist",title:"Spirit Mist",place:"valley",phase:"morning",text:"Qi condenses in the cool mist. Your dantian absorbs a small reserve.",reward:{qi:5}},
{id:"valley-night-echo",title:"Echo of the Valley",place:"valley",phase:"night",text:"The valley's quiet rhythm deepens your understanding of cultivation.",reward:{cultivation:5}},
{id:"sect-afternoon-lesson",title:"Open Training Yard",place:"sect",phase:"afternoon",text:"An instructor demonstrates a refined stance to the outer disciples.",reward:{reputation:2,flags:["observed-sect-lesson"]}},
{id:"sect-evening-bell",title:"Evening Bell",place:"sect",phase:"evening",text:"The evening bell marks the close of formal training. Your Qi settles.",reward:{qi:3}},
{id:"shrine-morning-petals",title:"Petals at the Shrine",place:"shrine",phase:"morning",text:"A cluster of spirit-touched petals rests beneath the old stone eaves.",reward:{items:{spiritGrass:1}}},
{id:"shrine-night-moonlight",title:"Moonlight on Stone",place:"shrine",phase:"night",text:"Moonlight reveals faint lines around the ancient inscription.",reward:{cultivation:8,flags:["moonlight-inscription-clue"]}},
{id:"market-morning-caravan",title:"Caravan Arrives",place:"market",phase:"morning",text:"A passing caravan brings new buyers and pays well for spare materials.",reward:{coins:8,flags:["met-market-caravan"]}},
{id:"market-evening-close",title:"Closing Stalls",place:"market",phase:"evening",text:"Merchants begin closing their stalls as the market quiets.",reward:{reputation:1}},
{id:"river-town-morning-ferry",title:"Ferry Ledger",place:"river-town",phase:"morning",text:"A ferry clerk records a new toll schedule. Lu Rui'an's caravan is due before dusk.",reward:{coins:4,flags:["river-toll-notice"]}},
{id:"river-town-evening-lanterns",title:"Lantern Crossing",place:"river-town",phase:"evening",text:"Lantern boats gather at the crossing. A safe passage restores your breath.",reward:{stamina:8,flags:["safe-river-crossing"]}},
{id:"mountain-pass-afternoon-patrol",title:"Pass Patrol",place:"mountain-pass",phase:"afternoon",text:"Azure patrols inspect the switchback road and share a warning about raiders.",reward:{reputation:1,flags:["heard-pass-warning"]}},
{id:"mine-night-resonance",title:"Resonance Below",place:"abandoned-mine",phase:"night",text:"A low pulse moves through the old iron seams. You recover a trace of spirit grass.",reward:{items:{spiritGrass:1},flags:["mine-resonance"]}},
{id:"grove-morning-stillwater",title:"Stillwater Dew",place:"hidden-grove",phase:"morning",text:"Dew gathers on silver leaves beside the silent pool.",reward:{items:{herb:1},flags:["stillwater-seen"]}}
];
export function advanceWorldTime(s:Save,minutes:number):WorldEventRecord|null{const total=s.hour*60+s.minute+minutes,days=Math.floor(total/1440),minuteOfDay=((total%1440)+1440)%1440;s.day+=days;s.hour=Math.floor(minuteOfDay/60);s.minute=minuteOfDay%60;updateNpcNeeds(s,minutes);if(days>0)updateTerritoryState(s,days);const phase=worldPhase(s.hour),key=s.day+":"+s.place+":"+phase;if(s.eventKeys.includes(key))return null;const candidates=worldEventCatalog.filter(event=>event.place===s.place&&event.phase===phase);if(candidates.length===0)return null;s.seed=(s.seed*48271)%2147483647;const event=candidates[s.seed%candidates.length],reward=event.reward??{};s.coins=Math.max(0,s.coins+(reward.coins??0));s.qi=Math.max(0,Math.min(deriveStats(s).maxQi,s.qi+(reward.qi??0)));s.cultivation=Math.max(0,s.cultivation+(reward.cultivation??0));s.reputation+=reward.reputation??0;s.perception+=reward.perception??0;s.stamina=Math.min(deriveStats(s).maxStamina,s.stamina+(reward.stamina??0));for(const [item,amount] of Object.entries(reward.items??{}) as [Item,number][])s.inventory[item]+=amount;s.flags=[...new Set([...s.flags,...(reward.flags??[])])];s.eventKeys=[...s.eventKeys,key].slice(-500);const entry:WorldEventRecord={id:event.id,day:s.day,hour:s.hour,minute:s.minute,place:s.place,title:event.title,text:event.text};s.worldEvents=[...s.worldEvents,entry].slice(-100);s.journal=[...s.journal,{id:"event-"+entry.id+"-"+entry.day+"-"+s.journal.length,day:s.day,title:event.title,text:event.text}].slice(-200);return entry;}
const DAILY_GATHER_LIMIT: Record<"herb"|"spiritGrass"|"ore"|"wood", number> = { herb: 4, spiritGrass: 2, ore: 3, wood: 4 };
function gatherStockKey(save: Pick<Save, "place" | "day">, item: "herb"|"spiritGrass"|"ore"|"wood"): string {
  return `gather-stock:${save.place}:${item}:${save.day}`;
}
/** Remaining successful harvests for this resource at this location until the next in-game day. */
export function gatherStockRemaining(save: Save, item: Item): number {
  if (!(item in DAILY_GATHER_LIMIT)) return 0;
  const resource = item as keyof typeof DAILY_GATHER_LIMIT;
  const used = Number(save.progress[gatherStockKey(save, resource)] ?? 0);
  return Math.max(0, DAILY_GATHER_LIMIT[resource] - (Number.isFinite(used) ? used : 0));
}

export function cultivationYieldForHour(hour:number):number{const normalized=((Math.floor(hour)%24)+24)%24;return normalized>=5&&normalized<7?15:normalized>=17&&normalized<21?13:12;}
export function action(s:Save,a:{type:"travel";place:Place}|{type:"gather";item:Item}|{type:"cultivate"|"train"|"rest"}){if(s.flags.includes("character-permanently-dead"))return {save:s,message:"This character has permanently died. Start a new journey to continue playing.",ok:false};const n=structuredClone(s);
if(a.type==="travel"){if(!places[s.place].links.includes(a.place))return {save:s,message:"That destination is not connected.",ok:false};if(n.stamina<5)return {save:s,message:"Too exhausted. Rest first.",ok:false};n.stamina-=5;n.place=a.place;if(a.place==="shrine")advanceQuest(n,"shrine-survey");const event=advanceWorldTime(n,120);const eventText=event?" "+event.text:"";return {save:record(n,"Journey continued",`You traveled to ${places[a.place].name}.${eventText}`),message:`Arrived at ${places[a.place].name}.${event?" "+event.title+": "+event.text:""}`,ok:true};}
if(a.type==="gather"){if(!places[s.place].resources.includes(a.item))return {save:s,message:"This resource is not found here.",ok:false};if(gatherStockRemaining(s,a.item)<=0)return {save:s,message:`No ${a.item} remains to gather in ${places[s.place].name} today. Try again after the next day.`,ok:false};if(n.stamina<8)return {save:s,message:"You need more stamina.",ok:false};n.stamina-=8;n.seed=(n.seed*48271)%2147483647;const amount=n.seed/2147483647>.12?1:0;if(amount){n.inventory[a.item]++;if(a.item in DAILY_GATHER_LIMIT){const resource=a.item as keyof typeof DAILY_GATHER_LIMIT;const stockKey=gatherStockKey(n,resource);n.progress[stockKey]=String(Number(n.progress[stockKey]??0)+1);}if(a.item==="herb"){advanceQuest(n,"herbalist-supply");progressSkill(n,"herbalism",20);}}const msg=amount?`Gathered 1 ${a.item}.`:"You searched but found nothing.";const event=advanceWorldTime(n,45);return {save:record(n,"Foraging",msg+(event?" "+event.text:"")),message:msg+(event?" "+event.title+": "+event.text:""),ok:!!amount};}
if(a.type==="cultivate"){if(n.stamina<10||n.qi<2)return {save:s,message:"Need at least 10 stamina and 2 Qi.",ok:false};n.stamina-=10;n.qi-=2;n.cultivation+=cultivationYieldForHour(n.hour);progressSkill(n,"cultivation",20);advanceWorldTime(n,90);if(n.cultivation>=100&&n.realm==="Mortal"){n.cultivation-=100;n.realm="Qi Gathering";n.level++;n.qi=Math.min(deriveStats(n).maxQi,n.qi+20);return {save:record(n,"First breakthrough","You cross into Qi Gathering. Your dantian holds a stable reserve of Qi."),message:"Breakthrough: Qi Gathering!",ok:true};}if(n.cultivation>=300&&n.realm==="Qi Gathering"){n.cultivation-=300;n.realm="Foundation Establishment";n.level+=2;return {save:record(n,"Foundation established","Your meridians settle into stronger circulation."),message:"Breakthrough: Foundation Establishment!",ok:true};}return {save:record(n,"Cultivation session","You settle your breathing and guide Qi through your meridians."),message:"You complete a cultivation session.",ok:true};}
if(a.type==="train"){const dailyTrainingKey=`training-sessions:${n.day}`;const dailyTrainingCount=Number(n.progress[dailyTrainingKey]??0);if(dailyTrainingCount>=3)return {save:s,message:"You have completed today's three training sessions. Rest and return tomorrow.",ok:false};if(n.stamina<15)return {save:s,message:"Need 15 stamina to train.",ok:false};n.progress[dailyTrainingKey]=String(dailyTrainingCount+1);n.stamina-=15;n.trainingSessions++;const attributesImproved=n.trainingSessions%3===0;if(attributesImproved){n.strength++;n.agility++;}advanceQuest(n,"disciple-training");advanceWorldTime(n,90);progressSkill(n,"unarmed",20);progressSkill(n,"footwork",20);if(n.trainingSessions>=3&&!n.techniques.includes("Iron Palm")){n.techniques.push("Iron Palm");return {save:record(n,"Technique learned","Repeated practice unlocks Iron Palm."),message:"Strength and agility improved. Technique learned: Iron Palm.",ok:true};}if(n.trainingSessions>=6&&!n.techniques.includes("Flowing Step")){n.techniques.push("Flowing Step");return {save:record(n,"Technique learned","Your footwork develops into Flowing Step."),message:"Strength and agility improved. Technique learned: Flowing Step.",ok:true};}return {save:record(n,"Martial practice",attributesImproved?"You repeat basic footwork and striking forms. Strength and agility improve.":"You repeat basic footwork and striking forms."),message:attributesImproved?"Strength and agility improved.":"Training complete. Attribute gains occur every three sessions.",ok:true};}
const derived=deriveStats(n);n.stamina=Math.min(derived.maxStamina,n.stamina+35);n.health=Math.min(derived.maxHealth,n.health+15);n.qi=Math.min(derived.maxQi,n.qi+12);advanceWorldTime(n,480);return {save:record(n,"Rest and recovery","You recover and let the day's noise settle."),message:"You recover. Time advances.",ok:true};}
export function begin(s:Save,id:string){const st=stories.find(x=>x.id===id);if(!st||st.place!==s.place||s.completed.includes(id)||s.progress[id])return {save:s,message:"This story cannot be started here.",ok:false};if(st.requiresFlags?.some(flag=>!s.flags.includes(flag))||st.requiresAnyFlags?.length&&!st.requiresAnyFlags.some(flag=>s.flags.includes(flag))||st.requiresCompleted?.some(story=>!s.completed.includes(story)))return {save:s,message:st.prerequisiteText??"Story prerequisites have not been met.",ok:false};const n={...s,progress:{...s.progress,[id]:st.nodes[0].id}};return {save:record(n,st.title,st.description),message:"Story started.",ok:true};}
export function decide(s:Save,id:string,cid:string):StoryDecisionResult{
  const story=stories.find(candidate=>candidate.id===id);
  const node=story?.nodes.find(candidate=>candidate.id===s.progress[id]);
  const choice=node?.choices.find(candidate=>candidate.id===cid);
  if(!story||!node||!choice)return {save:s,message:"Choice unavailable.",ok:false};
  if(node.requiredPlace&&s.place!==node.requiredPlace)return {save:s,message:"Travel to "+places[node.requiredPlace].name+" before making this decision.",ok:false};
  if(id==="herbalist"&&cid==="escort"&&!s.flags.includes("boar-king-defeated")&&!s.flags.includes("boar-evaded"))return {save:s,message:"The Boar King still controls the main path. Defeat it or guide Lin through the drainage passage first.",ok:false};

  const checkResult=choice.check
    ? attemptSkillCheck(s,choice.check.skill,choice.check.difficultyClass,resolveStoryCheckMode(s,choice.check))
    : null;
  const outcome:ChoiceOutcome=choice.check
    ? (checkResult!.success?choice.check.success:choice.check.failure)
    : choice;
  const n=structuredClone(checkResult?.save??s);

  if(outcome.coins!==undefined&&n.coins+outcome.coins<0)return {save:s,message:"Not enough coins.",ok:false};
  n.coins+=outcome.coins??0;
  n.reputation+=outcome.rep??0;
  n.qi=Math.min(deriveStats(n).maxQi,n.qi+(outcome.qi??0));

  if(outcome.relation){
    const [relationId,delta]=outcome.relation;
    n.relations[relationId]=Math.max(0,Math.min(100,(n.relations[relationId]??0)+delta));
    const npcId=({grandmother:"grandmother",lin:"lin",gatekeeper:"gatekeeper","outer-disciple":"outer-disciple","caravan-scout":"caravan-scout","mine-foreman":"mine-foreman","grove-hermit":"grove-hermit"} as Record<string,NpcId>)[relationId];
    if(npcId){
      const state=n.npcStates[npcId];
      state.affinity=Math.max(0,Math.min(100,state.affinity+delta));
      state.trust=Math.max(0,Math.min(100,state.trust+Math.trunc(delta/2)));
      state.memories=[...state.memories,"story:"+id+":"+cid].slice(-100);
      const faction=npcCatalog[npcId].faction;
      n.factionStanding[faction]=Math.max(-100,Math.min(100,n.factionStanding[faction]+Math.sign(delta)));
    }
  }

  for(const [item,amount] of Object.entries(outcome.items??{}) as [Item,number][]){
    if(n.inventory[item]+amount<0)return {save:s,message:"Not enough "+item+".",ok:false};
    n.inventory[item]+=amount;
  }
  n.flags=[...new Set([...n.flags,...(outcome.flags??[])])];
  if(id==="herbalist"&&outcome.next==="shrine")n.flags=[...new Set([...n.flags,"boar-king-spotted","lin-at-shrine","lin-injured"])];
  if(id==="herbalist"&&outcome.next==="ending-safe")n.flags=[...new Set([...n.flags,"lin-rescued"])];

  if(outcome.territory){
    const territory=n.territories[outcome.territory[0]];
    territory.pressure=Math.max(0,Math.min(100,territory.pressure+outcome.territory[1]));
    territory.stability=100-territory.pressure;
    territory.contested=territory.pressure>=60;
  }
  if(outcome.faction){
    const [faction,delta]=outcome.faction;
    n.factionStanding[faction]=Math.max(-100,Math.min(100,n.factionStanding[faction]+delta));
  }
  if((outcome.flags??[]).includes("studied-inscription")||(outcome.flags??[]).includes("copied-inscription")){
    advanceQuest(n,"shrine-inscription");
    const shrine=n.territories.shrine;
    shrine.pressure=Math.max(0,shrine.pressure-10);
    shrine.stability=100-shrine.pressure;
    shrine.contested=shrine.pressure>=60;
  }
  if((outcome.flags??[]).includes("lin-rescued")){
    const village=n.territories.village;
    village.pressure=Math.max(0,village.pressure-5);
    village.stability=100-village.pressure;
    village.contested=village.pressure>=60;
  }

  advanceWorldTime(n,30);
  if(outcome.next)n.progress[id]=outcome.next;
  else{
    delete n.progress[id];
    if(!n.completed.includes(id))n.completed.push(id);
  }

  const detail=checkResult
    ? checkResult.message+" "+outcome.detail
    : outcome.detail;
  const message=checkResult
    ? checkResult.message+" "+outcome.detail
    : outcome.next?"Decision recorded. The story continues.":story.title+" completed.";
  return {
    save:record(n,node.title,detail),
    message,
    ok:true,
    ...(checkResult?{
      roll:checkResult.roll,
      dice:checkResult.dice,
      mode:checkResult.mode,
      modifier:checkResult.modifier,
      total:checkResult.total,
      difficulty:checkResult.difficulty,
      success:checkResult.success,
      critical:checkResult.critical,
      skill:choice.check!.skill,
    }:{})
  };
}

export const conditionCatalog:Record<ConditionId,{name:string;damage:number;attackPenalty:number;defensePenalty:number;duration:number;description:string}>={
bleeding:{name:"Bleeding",damage:3,attackPenalty:0,defensePenalty:0,duration:2,description:"Open wounds cause recurring damage."},
poison:{name:"Poison",damage:2,attackPenalty:1,defensePenalty:0,duration:3,description:"Toxin weakens concentration and causes recurring damage."},
crippled:{name:"Crippled",damage:0,attackPenalty:2,defensePenalty:1,duration:2,description:"A damaged limb limits attacks and movement."},
exposed:{name:"Exposed",damage:0,attackPenalty:0,defensePenalty:2,duration:2,description:"Your guard is compromised."}
};
export const enemyCatalog:Record<string,{health:number;attack:number;defense:number;condition:ConditionId;conditionEvery:number;conditionAbility:"strength"|"dexterity"|"constitution";conditionDc:number;intent?:string;telegraph?:string}>={"Bamboo Bandit":{health:36,attack:8,defense:10,condition:"exposed",conditionEvery:3,conditionAbility:"dexterity",conditionDc:12},"Outer Disciple":{health:42,attack:7,defense:12,condition:"crippled",conditionEvery:3,conditionAbility:"constitution",conditionDc:12},"Wild Boar":{health:28,attack:9,defense:9,condition:"bleeding",conditionEvery:3,conditionAbility:"strength",conditionDc:12},"Iron-Tusk Boar King":{health:68,attack:11,defense:14,condition:"exposed",conditionEvery:2,conditionAbility:"dexterity",conditionDc:13,intent:"Iron-Tusk Charge",telegraph:"The beast lowers its scarred tusk and coils its forelegs before charging."},"Shrine Wraith":{health:50,attack:10,defense:13,condition:"poison",conditionEvery:3,conditionAbility:"constitution",conditionDc:14},"River Thug":{health:38,attack:9,defense:11,condition:"exposed",conditionEvery:3,conditionAbility:"dexterity",conditionDc:12},"Mountain Wolf":{health:44,attack:10,defense:12,condition:"bleeding",conditionEvery:3,conditionAbility:"strength",conditionDc:13},"Mine Raider":{health:48,attack:10,defense:12,condition:"crippled",conditionEvery:3,conditionAbility:"constitution",conditionDc:13},"Grove Warden":{health:52,attack:9,defense:14,condition:"poison",conditionEvery:3,conditionAbility:"constitution",conditionDc:14}};


export function initialLivingActorSeeds(): LivingActorSeed[] {
  const peopleById = new Map(regionOnePeople.map((person) => [person.personId, person]));
  const peopleByNpcId = new Map(regionOnePeople.filter((person) => person.npcId).map((person) => [person.npcId!, person]));
  const relationshipsFor = (npcId: NpcId): Record<string, number> => {
    const person = peopleByNpcId.get(npcId);
    if (!person) return {};
    const relationships: Record<string, number> = {};
    for (const link of regionOneFamilyLinks) {
      let endpoints: [string, string];
      let score: number;
      if (link.kind === "spouse") {
        endpoints = [link.personAId, link.personBId];
        score = 94;
      } else if (link.kind === "parent-child") {
        endpoints = [link.parentId, link.childId];
        score = 92;
      } else {
        endpoints = [link.guardianId, link.dependentId];
        score = 86;
      }
      if (!endpoints.includes(person.personId)) continue;
      const relatedPersonId = endpoints[0] === person.personId ? endpoints[1] : endpoints[0];
      const relatedPerson = peopleById.get(relatedPersonId);
      if (relatedPerson) relationships[relatedPerson.npcId ?? relatedPerson.personId] = score;
    }
    if (npcId === "herbalist") relationships.lin = 88;
    if (npcId === "lin") {
      relationships.herbalist = 88;
      relationships.grandmother = 94;
    }
    if (npcId === "grandmother") relationships.lin = 94;
    return relationships;
  };
  const npcActors: LivingActorSeed[] = (Object.entries(npcCatalog) as [NpcId, NpcDefinition][]).map(([id, npc]) => {
    const relationships = relationshipsFor(id);
    const identity = peopleByNpcId.get(id);
    const behaviorByNpc: Partial<Record<NpcId, LivingActorSeed["behavior"]>> = {
      herbalist: { aggression: 4, caution: 66, curiosity: 62, sociability: 72, territoriality: 18, fearfulness: 34, hungerDrive: 56, wanderlust: 18 },
      grandmother: { aggression: 2, caution: 82, curiosity: 32, sociability: 68, territoriality: 38, fearfulness: 48, hungerDrive: 52, wanderlust: 8 },
      lin: { aggression: 12, caution: 24, curiosity: 88, sociability: 76, territoriality: 18, fearfulness: 54, hungerDrive: 58, wanderlust: 72 },
      "caravan-scout": { aggression: 26, caution: 66, curiosity: 70, sociability: 46, territoriality: 12, fearfulness: 28, hungerDrive: 48, wanderlust: 82 },
      "market-trader": { aggression: 6, caution: 62, curiosity: 62, sociability: 86, territoriality: 28, fearfulness: 24, hungerDrive: 50, wanderlust: 30 },
      "outer-disciple": { aggression: 36, caution: 46, curiosity: 48, sociability: 42, territoriality: 34, fearfulness: 28, hungerDrive: 48, wanderlust: 28 },
    };
    const location = npc.schedule.morning ?? npc.home;
    return {
      id, name: npc.name, kind: "npc", homeLocationId: npc.home, locationId: location,
      present: npc.schedule.morning !== null, schedule: npc.schedule,
      scheduleOverrides: npc.afterFlag ? [{ flag: npc.afterFlag.flag, schedule: npc.afterFlag.schedule }] : [],
      occupation: identity?.occupation ?? npc.role,
      factionId: identity?.faction ?? npc.faction,
      householdId: identity?.householdId,
      background: identity?.background,
      ageAtWorldStart: identity?.ageAtWorldStart,
      relationships,
      behavior: behaviorByNpc[id] ?? { aggression: 8, caution: 58, curiosity: 42, sociability: 55, territoriality: 12, fearfulness: 38, hungerDrive: 48, wanderlust: 22 },
      exposure: id === "lin" ? 82 : id === "grandmother" ? 72 : 44,
      defense: id === "lin" ? 18 : id === "grandmother" ? 24 : 42,
      health: 100, maxHealth: 100, decisionIntervalMinutes: 60,
    };
  });
  const locations: Record<string, Place> = {
    "Bamboo Bandit": "forest", "Outer Disciple": "sect", "Wild Boar": "valley",
    "Shrine Wraith": "shrine", "River Thug": "river-town", "Mountain Wolf": "mountain-pass",
    "Mine Raider": "abandoned-mine", "Grove Warden": "hidden-grove",
  };
  const factionAgents = new Set(["Bamboo Bandit", "Outer Disciple", "River Thug", "Mine Raider"]);
  const entities: LivingActorSeed[] = Object.entries(enemyCatalog).filter(([name]) => name !== "Iron-Tusk Boar King").map(([name, profile]) => {
    const entitySlug = name === "Wild Boar" ? "wild-boar-encounter" : name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const id = "entity:" + entitySlug;
    const kind: LivingActorSeed["kind"] = factionAgents.has(name) ? "faction-agent" : name === "Wild Boar" || name === "Mountain Wolf" ? "wildlife" : "monster";
    return {
      id, name, kind, homeLocationId: locations[name], locationId: locations[name], present: true,
      behavior: {
        aggression: factionAgents.has(name) ? 52 : profile.attack >= 10 ? 72 : 44,
        caution: profile.defense >= 13 ? 62 : 40,
        curiosity: 36, sociability: factionAgents.has(name) ? 30 : 6,
        territoriality: factionAgents.has(name) ? 48 : 64,
        fearfulness: profile.defense >= 13 ? 30 : 46,
        hungerDrive: kind === "wildlife" ? 78 : 54,
        wanderlust: kind === "wildlife" ? 62 : 28,
      },
      exposure: 64, defense: profile.defense * 4, health: profile.health, maxHealth: profile.health,
      decisionIntervalMinutes: 180,
    };
  });
  const familyActors: LivingActorSeed[] = regionOnePeople
    .filter((person) => !person.npcId)
    .map((person) => {
      const homeLocationId = person.home === "river-road" ? "river-town" : places[person.home as Place] ? person.home : "village";
      const deceased = person.status === "deceased";
      return {
        id: person.personId,
        name: person.givenName + " " + person.familyName,
        kind: "npc" as const,
        initialStatus: deceased ? "dead" as const : "alive" as const,
        homeLocationId,
        locationId: homeLocationId,
        present: !deceased && person.status !== "offstage",
        schedule: deceased || person.status === "offstage"
          ? { morning: null, afternoon: null, evening: null, night: null }
          : { morning: homeLocationId, afternoon: homeLocationId, evening: homeLocationId, night: null },
        occupation: person.occupation,
        factionId: person.faction,
        householdId: person.householdId,
        background: person.background,
        ageAtWorldStart: person.ageAtWorldStart,
        behavior: {
          aggression: 2,
          caution: person.status === "offstage" ? 72 : 55,
          curiosity: 45,
          sociability: 58,
          territoriality: 14,
          fearfulness: 42,
          hungerDrive: 50,
          wanderlust: person.status === "travelling" || person.status === "offstage" ? 56 : 16,
        },
        decisionIntervalMinutes: 60,
      };
    });
  const wildlifePopulations: LivingActorSeed[] = [
    { id: "wildlife:mountain-deer", name: "Mountain deer herd", kind: "wildlife", homeLocationId: "valley", locationId: "valley", behavior: { aggression: 4, caution: 84, curiosity: 48, sociability: 68, territoriality: 8, fearfulness: 88, hungerDrive: 70, wanderlust: 68 }, exposure: 28, defense: 10, health: 160, maxHealth: 160, decisionIntervalMinutes: 120 },
    { id: "wildlife:wild-hare", name: "Wild hare colony", kind: "wildlife", homeLocationId: "forest", locationId: "forest", behavior: { aggression: 2, caution: 78, curiosity: 46, sociability: 52, territoriality: 4, fearfulness: 86, hungerDrive: 74, wanderlust: 62 }, exposure: 22, defense: 4, health: 90, maxHealth: 90, decisionIntervalMinutes: 90 },
    { id: "wildlife:mountain-pheasant", name: "Mountain pheasants", kind: "wildlife", homeLocationId: "forest", locationId: "forest", behavior: { aggression: 3, caution: 70, curiosity: 58, sociability: 44, territoriality: 3, fearfulness: 80, hungerDrive: 64, wanderlust: 50 }, exposure: 24, defense: 8, health: 100, maxHealth: 100, decisionIntervalMinutes: 120 },
    { id: "wildlife:river-carp", name: "River carp shoal", kind: "wildlife", homeLocationId: "river-town", locationId: "river-town", behavior: { aggression: 0, caution: 24, curiosity: 32, sociability: 78, territoriality: 0, fearfulness: 38, hungerDrive: 62, wanderlust: 18 }, exposure: 12, defense: 4, health: 120, maxHealth: 120, decisionIntervalMinutes: 180 },
    { id: "wildlife:wild-boar", name: "Forest wild boar herd", kind: "wildlife", homeLocationId: "forest", locationId: "forest", behavior: { aggression: 38, caution: 62, curiosity: 42, sociability: 36, territoriality: 58, fearfulness: 66, hungerDrive: 82, wanderlust: 42 }, exposure: 58, defense: 28, health: 150, maxHealth: 150, decisionIntervalMinutes: 120 },
  ];
  return [...npcActors, ...familyActors, ...entities, ...wildlifePopulations];
}


type EnemyAttackSummary={enemyId:string;enemyName:string;roll:number;dice:number[];mode:"normal"|"advantage"|"disadvantage";modifier:number;total:number;difficulty:number;success:boolean;damage:number;damageDice:number[];critical:boolean};
type MultiEnemyConditionSave={enemyId:string;enemyName:string;roll:number;modifier:number;total:number;difficulty:number;success:boolean;ability:string};
type MultiEnemyTurnResult={enemyId:string;enemyName:string;movement:number;attack?:EnemyAttackSummary;conditionSave?:MultiEnemyConditionSave};

function syncCombatTarget(fight:CombatState,target?:CombatEnemyState){
  if(!target)return;
  fight.targetId=target.id;
  fight.enemy=target.name;
  fight.enemyHealth=target.health;
  fight.enemyMaxHealth=target.maxHealth;
  fight.enemyAttack=target.attack;
  fight.enemyDefense=target.defense;
  fight.distanceFt=target.distanceFt;
  fight.enemyReactionAvailable=target.reactionAvailable;
}

function resolveMultiEnemyActor(n:Save,fight:CombatState,enemy:CombatEnemyState,guarding:boolean,dodging:boolean):MultiEnemyTurnResult{
  const movement=enemy.health>0&&enemy.distanceFt>5?Math.min(30,enemy.distanceFt-5):0;
  if(movement>0)enemy.distanceFt=Math.max(5,enemy.distanceFt-movement);
  enemy.reactionAvailable=true;
  if(enemy.health<=0||enemy.distanceFt>5)return {enemyId:enemy.id,enemyName:enemy.name,movement};
  const techniqueGuard=n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?2:n.activeTechnique==="Iron Guard"&&n.weapon==="iron-staff"?3:0;
  const armor=effectiveEquipment(n,n.armor);
  const conditionDefensePenalty=fight.playerEffects.reduce((sum,effect)=>sum+effect.defensePenalty,0);
  const playerArmorClass=calculateCombatArmorClass({dexterityScore:Math.max(1,Math.min(30,n.agility+5)),armorBonus:armor.defenseBonus,techniqueBonus:techniqueGuard,conditionPenalty:conditionDefensePenalty});
  const strike=resolveWeaponStrike({seed:n.seed,attackModifier:Math.max(0,enemy.attack-5),targetArmorClass:playerArmorClass+(guarding?4:0),damageDice:"1d6",damageModifier:Math.max(1,Math.floor(enemy.attack/2)),mode:guarding||dodging?"disadvantage":"normal"});
  n.seed=strike.nextSeed;
  if(strike.hit&&strike.damage>0){
    n.health=Math.max(0,n.health-strike.damage);
    n.equipmentDurability[n.armor]=Math.max(0,n.equipmentDurability[n.armor]-1);
  }
  let conditionSave:MultiEnemyConditionSave|undefined;
  const definition=enemyCatalog[enemy.name]??enemyCatalog["Bamboo Bandit"];
  if(fight.round%definition.conditionEvery===0&&!fight.playerEffects.some(effect=>effect.id===definition.condition)){
    const scores={strength:Math.max(1,Math.min(30,n.strength+5)),dexterity:Math.max(1,Math.min(30,n.agility+5)),constitution:Math.max(1,Math.min(30,n.constitution+5)),intelligence:Math.max(1,Math.min(30,n.perception+5)),wisdom:Math.max(1,Math.min(30,n.spirit+5)),charisma:Math.max(1,Math.min(30,n.charisma+5))};
    const save=resolveSavingThrow({seed:n.seed,scores,ability:definition.conditionAbility,difficultyClass:definition.conditionDc,characterLevel:Math.max(1,Math.min(20,n.level)),bonus:guarding?2:0});
    n.seed=save.nextSeed;
    conditionSave={enemyId:enemy.id,enemyName:enemy.name,roll:save.selected,modifier:save.modifier,total:save.total,difficulty:definition.conditionDc,success:save.success,ability:definition.conditionAbility};
    if(!save.success){
      const effect=conditionCatalog[definition.condition];
      fight.playerEffects.push({id:definition.condition,remaining:effect.duration,damage:effect.damage,attackPenalty:effect.attackPenalty,defensePenalty:effect.defensePenalty});
    }
  }
  return {
    enemyId:enemy.id,
    enemyName:enemy.name,
    movement,
    attack:{enemyId:enemy.id,enemyName:enemy.name,roll:strike.attack.selected,dice:strike.attack.dice.map(die=>die.value),mode:strike.attack.mode,modifier:strike.attack.modifier,total:strike.attack.total,difficulty:playerArmorClass+(guarding?4:0),success:strike.hit,damage:strike.damage,damageDice:strike.damageRolls,critical:strike.criticalHit},
    conditionSave,
  };
}

function clearCombatBonusState(save:Save){for(const key of Object.keys(save.progress))if(key.startsWith("combat-bonus-used:"))delete save.progress[key];save.flags=save.flags.filter(flag=>!flag.startsWith("combat-advantage-next-attack:"));}

function startMultiCombat(s:Save,names:string[]){
  if(s.combat)return {save:s,message:"You are already in combat.",ok:false as const};
  if(names.length<2||names.length>4)return {save:s,message:"A group encounter requires two to four opponents.",ok:false as const};
  const n=structuredClone(s);
  clearCombatBonusState(n);
  const enemyNames=names.map(name=>enemyCatalog[name]?name:"Bamboo Bandit");
  const combatants=[{id:"player",dexterityScore:Math.max(1,Math.min(30,n.agility+5))},...enemyNames.map((name,index)=>({id:index===0?"enemy":"enemy-"+(index+1),dexterityScore:10}))];
  const initiative=resolveInitiative({seed:n.seed,combatants});
  n.seed=initiative.nextSeed;
  const enemies:CombatEnemyState[]=enemyNames.map((name,index)=>{
    const id=index===0?"enemy":"enemy-"+(index+1);
    const stats=enemyCatalog[name];
    const roll=initiative.rolls.find(item=>item.id===id)!;
    return {id,name,health:stats.health,maxHealth:stats.health,attack:stats.attack,defense:stats.defense,initiative:roll.initiative,initiativeRoll:roll.roll,initiativeModifier:roll.modifier,distanceFt:5,reactionAvailable:true};
  });
  const primary=enemies[0];
  const playerRoll=initiative.rolls.find(item=>item.id==="player")!;
  n.combat={enemy:primary.name,enemyHealth:primary.health,enemyMaxHealth:primary.maxHealth,enemyAttack:primary.attack,enemyDefense:primary.defense,guarding:false,round:1,playerEffects:[],distanceFt:5,movementRemaining:30,enemyReactionAvailable:true,initiativeOrder:initiative.order,initiativeRolls:initiative.rolls.map(item=>({id:item.id,initiative:item.initiative,roll:item.roll,modifier:item.modifier})),playerInitiative:playerRoll.initiative,enemyInitiative:enemies[0].initiative,enemies,targetId:primary.id};
  const playerIndex=initiative.order.indexOf("player");
  const openingAttacks:EnemyAttackSummary[]=[];
  for(const actorId of initiative.order.slice(0,playerIndex)){
    const enemy=enemies.find(item=>item.id===actorId);
    if(!enemy)continue;
    const resolved=resolveMultiEnemyActor(n,n.combat,enemy,false,false);
    if(resolved.attack)openingAttacks.push(resolved.attack);
    if(n.health<=0){n.combat.deathSaves={successes:0,failures:0,status:"dying"};break;}
  }
  syncCombatTarget(n.combat,enemies.find(item=>item.id===n.combat!.targetId));
  const firstId=initiative.order[0];
  const firstName=firstId==="player"?n.name:(enemies.find(item=>item.id===firstId)?.name??"Opponent");
  const openingText=openingAttacks.map(item=>item.enemyName+": d20 "+item.dice.join("/")+" + "+item.modifier+" = "+item.total+" vs AC "+item.difficulty+", "+item.damage+" damage").join("; ");
  const message=openingAttacks.length?openingAttacks.length+" opponent(s) win initiative and attack before you act. "+openingText:"You win initiative against "+enemies.length+" opponents. Choose a target and act first.";
  return {save:record(n,"Group encounter","You face "+enemies.length+" opponents: "+enemyNames.join(", ")+". Initiative order: "+initiative.order.map(id=>id==="player"?n.name:(enemies.find(item=>item.id===id)?.name??id)).join(" → ")+". "+firstName+" acts first."),message,ok:true as const,initiative:n.combat.initiativeOrder,openingAttacks,openingAttack:openingAttacks[openingAttacks.length-1]};
}

function moveInMultiCombat(s:Save,feet:number,direction:"toward"|"away"){
  const n=structuredClone(s),fight=n.combat!,enemies=fight.enemies??[];
  const target=enemies.find(item=>item.id===fight.targetId&&item.health>0)??enemies.find(item=>item.health>0);
  if(!target)return {save:s,message:"There is no living opponent to move against.",ok:false as const,opportunityAttack:undefined,opportunityAttacks:[] as EnemyAttackSummary[]};
  syncCombatTarget(fight,target);
  const remaining=fight.movementRemaining??30;
  if(feet>remaining)return {save:s,message:"You have only "+remaining+" feet of movement remaining this turn.",ok:false as const,opportunityAttack:undefined,opportunityAttacks:[] as EnemyAttackSummary[]};
  const startingDistance=target.distanceFt;
  const movement=direction==="toward"?Math.min(feet,Math.max(0,startingDistance-5)):feet;
  if(movement<=0)return {save:s,message:"You are already within melee reach of that opponent.",ok:false as const,opportunityAttack:undefined,opportunityAttacks:[] as EnemyAttackSummary[]};
  const guarding=fight.guarding;
  const techniqueGuard=n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?2:n.activeTechnique==="Iron Guard"&&n.weapon==="iron-staff"?3:0;
  const armor=effectiveEquipment(n,n.armor);
  const penalty=fight.playerEffects.reduce((sum,effect)=>sum+effect.defensePenalty,0);
  const ac=calculateCombatArmorClass({dexterityScore:Math.max(1,Math.min(30,n.agility+5)),armorBonus:armor.defenseBonus,techniqueBonus:techniqueGuard,conditionPenalty:penalty});
  const opportunityAttacks:EnemyAttackSummary[]=[];
  if(direction==="away"){
    for(const enemy of enemies){
      if(enemy.health<=0||enemy.distanceFt>5||!enemy.reactionAvailable)continue;
      const strike=resolveWeaponStrike({seed:n.seed,attackModifier:Math.max(0,enemy.attack-5),targetArmorClass:ac+(guarding?4:0),damageDice:"1d6",damageModifier:Math.max(1,Math.floor(enemy.attack/2))});
      n.seed=strike.nextSeed;
      enemy.reactionAvailable=false;
      if(strike.hit&&strike.damage>0){n.health=Math.max(0,n.health-strike.damage);n.equipmentDurability[n.armor]=Math.max(0,n.equipmentDurability[n.armor]-1);}
      opportunityAttacks.push({enemyId:enemy.id,enemyName:enemy.name,roll:strike.attack.selected,dice:strike.attack.dice.map(die=>die.value),mode:strike.attack.mode,modifier:strike.attack.modifier,total:strike.attack.total,difficulty:ac+(guarding?4:0),success:strike.hit,damage:strike.damage,damageDice:strike.damageRolls,critical:strike.criticalHit});
      if(n.health<=0){fight.deathSaves={successes:0,failures:0,status:"dying"};break;}
    }
  }
  if(n.health>0){
    if(direction==="toward")target.distanceFt=Math.max(5,target.distanceFt-movement);
    else for(const enemy of enemies)if(enemy.health>0)enemy.distanceFt+=movement;
    fight.movementRemaining=remaining-movement;
  }
  syncCombatTarget(fight,target);
  const message=opportunityAttacks.length?"You move "+(n.health>0?movement:0)+" feet away. "+opportunityAttacks.map(item=>item.enemyName+" "+(item.success?"hits":"misses")+" for "+item.damage+" damage").join("; ")+".":"You move "+(n.health>0?movement:0)+" feet "+(direction==="toward"?"closer":"away")+".";
  return {save:record(n,"Combat movement",message),message,ok:true as const,movement:n.health>0?movement:0,distanceFt:target.distanceFt,movementRemaining:fight.movementRemaining??remaining,opportunityAttack:opportunityAttacks[opportunityAttacks.length-1],opportunityAttacks};
}

export function selectCombatTarget(s:Save,id:string){
  if(!s.combat?.enemies?.length)return {save:s,message:"This encounter has no selectable targets.",ok:false as const};
  const n=structuredClone(s);
  const target=n.combat!.enemies!.find(item=>item.id===id);
  if(!target||target.health<=0)return {save:s,message:"That opponent is no longer a valid target.",ok:false as const};
  syncCombatTarget(n.combat!,target);
  return {save:n,message:"Target selected: "+target.name+".",ok:true as const};
}

function combatTurnMulti(s:Save,move:"attack"|"technique"|"guard"|"dodge"|"use-healing-pill"|"use-qi-pill"){
  const n=structuredClone(s),fight=n.combat!;
  if(n.health<=0)return {save:s,message:"You are at 0 HP. Roll a death saving throw before taking another combat action.",ok:false as const};
  const enemies=fight.enemies??[];
  const target=enemies.find(item=>item.id===fight.targetId&&item.health>0)??enemies.find(item=>item.health>0);
  if(!target)return {save:s,message:"There are no living opponents left to fight.",ok:false as const};
  syncCombatTarget(fight,target);
  if((move==="attack"||move==="technique")&&target.distanceFt>5)return {save:s,message:"You are outside melee reach. Move within 5 feet of "+target.name+" before attacking.",ok:false as const};
  if(move==="technique"&&!n.techniques.includes(n.activeTechnique))return {save:s,message:"You have not learned the equipped technique.",ok:false as const};
  if(move==="use-healing-pill"){
    if(n.inventory.healingPill<1)return {save:s,message:"You have no Healing Pills.",ok:false as const};
    if(n.health>=deriveStats(n).maxHealth)return {save:s,message:"Your health is already full.",ok:false as const};
    n.inventory.healingPill--;n.health=Math.min(deriveStats(n).maxHealth,n.health+35);
  }
  if(move==="use-qi-pill"){
    if(n.inventory.qiPill<1)return {save:s,message:"You have no Qi Pills.",ok:false as const};
    if(n.qi>=deriveStats(n).maxQi)return {save:s,message:"Your Qi is already full.",ok:false as const};
    n.inventory.qiPill--;n.qi=Math.min(deriveStats(n).maxQi,n.qi+30);
  }
  let attackSummary:{roll:number;dice:number[];mode:"normal"|"advantage"|"disadvantage";modifier:number;total:number;difficulty:number;success:boolean;critical:boolean;damage:number;damageRolls:number[]}|undefined;
  if(move==="attack"||move==="technique"){
    const techniqueCost=move==="technique"?(n.activeTechnique==="Iron Palm"||n.activeTechnique==="Rising Spear"?8:n.activeTechnique==="Iron Guard"?7:6):6;
    if(n.stamina<techniqueCost)return {save:s,message:"You need "+techniqueCost+" stamina to attack.",ok:false as const};
    n.stamina-=techniqueCost;
    const weapon=effectiveEquipment(n,n.weapon),derived=deriveStats(n);
    const attackSkill=n.activeTechnique==="Iron Palm"?"unarmed":n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?"footwork":n.activeTechnique==="Rising Spear"||n.weapon==="bamboo-spear"?"polearms":n.activeTechnique==="Iron Guard"||n.weapon==="iron-staff"?"staff":"swordsmanship";
    const masteryLevel=n.skills[attackSkill].level,characterProficiency=proficiencyBonus(Math.max(1,Math.min(20,n.level)));
    const skillBonus=masteryLevel>=5?characterProficiency*2:masteryLevel>=1?characterProficiency:0;
    const conditionAttackPenalty=fight.playerEffects.reduce((sum,effect)=>sum+effect.attackPenalty,0);
    const techniqueBonus=move!=="technique"?0:n.activeTechnique==="Iron Palm"?4:n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?1:n.activeTechnique==="Rising Spear"&&n.weapon==="bamboo-spear"?4:n.activeTechnique==="Iron Guard"&&n.weapon==="iron-staff"?1:0;
    const profile=WEAPON_PROFILES[n.weapon];
    const feintKey=`combat-advantage-next-attack:${fight.round}`;const feintAdvantage=n.flags.includes(feintKey);if(feintAdvantage)n.flags=n.flags.filter(flag=>flag!==feintKey);const strike=resolveWeaponStrike({seed:n.seed,attackModifier:derived.attackModifier+weapon.accuracyBonus+skillBonus-conditionAttackPenalty,targetArmorClass:target.defense,damageDice:profile.damageDice,damageModifier:Math.floor(n.strength/2)+weapon.damageBonus+techniqueBonus,mode:feintAdvantage?"advantage":"normal"});
    n.seed=strike.nextSeed;
    attackSummary={roll:strike.attack.selected,dice:strike.attack.dice.map(die=>die.value),mode:strike.attack.mode,modifier:strike.attack.modifier,total:strike.attack.total,difficulty:target.defense,success:strike.hit,critical:strike.criticalHit,damage:strike.damage,damageRolls:[...strike.damageRolls]};
    target.health=Math.max(0,target.health-strike.damage);
    n.equipmentDurability[n.weapon]=Math.max(0,n.equipmentDurability[n.weapon]-1);
    progressSkill(n,attackSkill,10);
    syncCombatTarget(fight,target);
    if(enemies.every(item=>item.health<=0)){
      n.combat=null;n.coins+=12;n.reputation+=2;
      if(enemies.some(item=>item.name==="Outer Disciple")&&n.place==="sect"){advanceQuest(n,"sect-duel");n.factionStanding["azure-sect"]=Math.min(100,n.factionStanding["azure-sect"]+1);}
      if(enemies.some(item=>item.name==="Bamboo Bandit")&&n.place==="forest"){const territory=n.territories.forest;territory.pressure=Math.max(0,territory.pressure-8);territory.stability=100-territory.pressure;territory.contested=territory.pressure>=60;n.factionStanding.willowbank=Math.min(100,n.factionStanding.willowbank+2);n.factionStanding["bamboo-bandits"]=Math.max(-100,n.factionStanding["bamboo-bandits"]-2);}
      return {save:record(n,"Victory","You defeat the entire group and recover 12 coins."),message:"Victory. All "+enemies.length+" opponents are defeated. You gained 12 coins.",ok:true as const,attack:attackSummary};
    }
    if(target.health<=0){
      const next=enemies.find(item=>item.health>0);
      if(next)syncCombatTarget(fight,next);
    }
  }
  const guarding=move==="guard"||fight.guarding;
  const dodging=move==="dodge";
  fight.guarding=move==="guard";
  const playerIndex=Math.max(0,fight.initiativeOrder?.indexOf("player")??0);
  const enemyIds=fight.initiativeOrder??enemies.map(item=>item.id);
  const afterPlayer=enemyIds.slice(playerIndex+1);
  const beforePlayer=enemyIds.slice(0,playerIndex);
  const enemyAttacks:EnemyAttackSummary[]=[];
  const conditionSaves:MultiEnemyConditionSave[]=[];
  const resolveGroupSegment=(ids:string[])=>{
    for(const id of ids){
      const enemy=enemies.find(item=>item.id===id);
      if(!enemy||enemy.health<=0||n.health<=0)continue;
      const result=resolveMultiEnemyActor(n,fight,enemy,guarding,dodging);
      if(result.attack)enemyAttacks.push(result.attack);
      if(result.conditionSave)conditionSaves.push(result.conditionSave);
      if(n.health<=0){fight.deathSaves={successes:0,failures:0,status:"dying"};break;}
    }
  };
  resolveGroupSegment(afterPlayer);
  if(n.health>0){
    fight.round++;
    resolveGroupSegment(beforePlayer);
  }
  const statusDamage=fight.playerEffects.reduce((sum,effect)=>sum+effect.damage,0);
  n.health=Math.max(0,n.health-statusDamage);
  fight.playerEffects=fight.playerEffects.map(effect=>({...effect,remaining:effect.remaining-1})).filter(effect=>effect.remaining>0);
  if(n.health===0)fight.deathSaves={successes:0,failures:0,status:"dying"};
  fight.movementRemaining=30;
  fight.guarding=false;
  const currentTarget=enemies.find(item=>item.id===fight.targetId&&item.health>0)??enemies.find(item=>item.health>0);
  if(currentTarget)syncCombatTarget(fight,currentTarget);
  if(n.health===0)return {save:record(n,"Dying","You fall to 0 HP. Your next combat action must be a death saving throw."),message:"You are at 0 HP. Roll a death saving throw.",ok:true as const,deathSaveRequired:true,attack:attackSummary,enemyAttacks,enemyAttack:enemyAttacks[enemyAttacks.length-1],conditionSave:conditionSaves[conditionSaves.length-1]};
  const summary=enemyAttacks.map(item=>item.enemyName+": d20 "+item.dice.join("/")+" + "+item.modifier+" = "+item.total+" vs AC "+item.difficulty+", "+item.damage+" damage").join("; ");
  const message=(move==="guard"?"You guard against the next exchange.":move==="dodge"?"You focus on evasion.":"You "+(move==="attack"?"strike":"act")+" against "+target.name+".")+(attackSummary?" Attack "+attackSummary.roll+" + "+attackSummary.modifier+" = "+attackSummary.total+" vs AC "+attackSummary.difficulty+", damage "+attackSummary.damage+".":"")+(summary?" Enemy turns: "+summary+".":"")+(statusDamage?" Conditions deal "+statusDamage+" damage.":"");
  return {save:record(n,"Combat exchange",message),message,ok:true as const,attack:attackSummary,enemyAttacks,enemyAttack:enemyAttacks[enemyAttacks.length-1],conditionSaves,conditionSave:conditionSaves[conditionSaves.length-1]};
}

export function moveInCombat(s:Save,feet:number,direction:"toward"|"away"){
  if(!s.combat)return {save:s,message:"You are not in combat.",ok:false as const,opportunityAttack:undefined};
  if(s.health<=0)return {save:s,message:"You cannot move while making death saves.",ok:false as const,opportunityAttack:undefined};
  if(!Number.isSafeInteger(feet)||feet<=0||feet%5!==0)return {save:s,message:"Movement must be a positive distance in 5-foot increments.",ok:false as const,opportunityAttack:undefined};
  if(s.combat.enemies&&s.combat.enemies.length>1)return moveInMultiCombat(s,feet,direction);
  const n=structuredClone(s),fight=n.combat!;
  const remaining=fight.movementRemaining??30;
  if(feet>remaining)return {save:s,message:"You have only "+remaining+" feet of movement remaining this turn.",ok:false as const,opportunityAttack:undefined};
  const startingDistance=fight.distanceFt??5;
  const movement=direction==="toward"?Math.min(feet,Math.max(0,startingDistance-5)):feet;
  if(movement<=0)return {save:s,message:"You are already within melee reach.",ok:false as const,opportunityAttack:undefined};
  const endingDistance=direction==="toward"?Math.max(5,startingDistance-movement):startingDistance+movement;
  let opportunityAttack:{roll:number;dice:number[];mode:"normal"|"advantage"|"disadvantage";modifier:number;total:number;difficulty:number;success:boolean;damage:number;damageDice:number[];critical:boolean}|undefined;
  if(direction==="away"&&startingDistance<=5&&endingDistance>5&&fight.enemyReactionAvailable!==false){
    const techniqueGuard=n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?2:n.activeTechnique==="Iron Guard"&&n.weapon==="iron-staff"?3:0;
    const armor=effectiveEquipment(n,n.armor);
    const conditionDefensePenalty=fight.playerEffects.reduce((sum,effect)=>sum+effect.defensePenalty,0);
    const guarding=fight.guarding;
    const playerArmorClass=calculateCombatArmorClass({dexterityScore:Math.max(1,Math.min(30,n.agility+5)),armorBonus:armor.defenseBonus,techniqueBonus:techniqueGuard,conditionPenalty:conditionDefensePenalty});
    const strike=resolveWeaponStrike({seed:n.seed,attackModifier:Math.max(0,fight.enemyAttack-5),targetArmorClass:playerArmorClass+(guarding?4:0),damageDice:"1d6",damageModifier:Math.max(1,Math.floor(fight.enemyAttack/2))});
    n.seed=strike.nextSeed;
    fight.enemyReactionAvailable=false;
    if(strike.damage>0&&strike.hit){n.health=Math.max(0,n.health-strike.damage);n.equipmentDurability[n.armor]=Math.max(0,n.equipmentDurability[n.armor]-1);}
    opportunityAttack={roll:strike.attack.selected,dice:strike.attack.dice.map(die=>die.value),mode:strike.attack.mode,modifier:strike.attack.modifier,total:strike.attack.total,difficulty:playerArmorClass+(guarding?4:0),success:strike.hit,damage:strike.damage,damageDice:strike.damageRolls,critical:strike.criticalHit};
    if(n.health===0)fight.deathSaves={successes:0,failures:0,status:"dying"};
  }
  if(n.health>0){fight.distanceFt=endingDistance;fight.movementRemaining=remaining-movement;}
  const actualMovement=n.health>0?movement:0;
  const message=opportunityAttack
    ?"You move "+actualMovement+" feet away. "+(opportunityAttack.success?"The enemy's opportunity attack hits for "+opportunityAttack.damage+" damage.":"The enemy's opportunity attack misses.")+" Distance: "+(fight.distanceFt??startingDistance)+" feet."
    :"You move "+actualMovement+" feet "+(direction==="toward"?"closer":"away")+". Distance: "+(fight.distanceFt??startingDistance)+" feet; "+(fight.movementRemaining??remaining)+" feet of movement remain.";
  return {save:record(n,"Combat movement",message),message,ok:true as const,movement:actualMovement,distanceFt:fight.distanceFt??startingDistance,movementRemaining:fight.movementRemaining??remaining,opportunityAttack};
}

export function startCombat(s:Save,enemy:string|string[]){if(s.health<=0||s.flags.includes("character-permanently-dead"))return {save:s,message:s.flags.includes("character-permanently-dead")?"This character has permanently died.":"You cannot start an encounter at 0 HP. Recover first.",ok:false};if(Array.isArray(enemy))return startMultiCombat(s,enemy);if(enemy==="Iron-Tusk Boar King"&&(s.place!=="shrine"||s.progress.herbalist!=="boss"||s.flags.includes("boar-king-defeated")||s.livingWorld.actors["iron-tusk-boar-king"]?.status==="dead"||(s.livingWorld.actors["iron-tusk-boar-king"]?.health??0)<=0))return {save:s,message:"The Iron-Tusk Boar King cannot be confronted here or before the trail leads you to its den.",ok:false};if(s.combat)return {save:s,message:"You are already in combat.",ok:false};const n=structuredClone(s);clearCombatBonusState(n);const encounter=enemyCatalog[enemy]?enemy:"Bamboo Bandit";const stats=enemyCatalog[encounter];const persistentBoss=n.livingWorld.actors["iron-tusk-boar-king"];const encounterHealth=encounter==="Iron-Tusk Boar King"?Math.max(1,Math.min(stats.health,persistentBoss?.health??stats.health)):stats.health;const encounterMaxHealth=encounter==="Iron-Tusk Boar King"?(persistentBoss?.maxHealth??stats.health):stats.health;const initiative=resolveInitiative({seed:n.seed,combatants:[{id:"player",dexterityScore:Math.max(1,Math.min(30,n.agility+5))},{id:"enemy",dexterityScore:10}]});n.seed=initiative.nextSeed;n.combat={enemy:encounter,enemyHealth:encounterHealth,enemyMaxHealth:encounterMaxHealth,enemyAttack:stats.attack,enemyDefense:stats.defense,guarding:false,round:1,playerEffects:[],distanceFt:5,movementRemaining:30,enemyReactionAvailable:true,initiativeOrder:initiative.order as ("player"|"enemy")[],playerInitiative:initiative.rolls.find(item=>item.id==="player")?.initiative??0,enemyInitiative:initiative.rolls.find(item=>item.id==="enemy")?.initiative??0};let openingAttack:{roll:number;dice:number[];mode:"normal"|"advantage"|"disadvantage";modifier:number;total:number;difficulty:number;success:boolean;damage:number;damageDice:number[];critical:boolean}|undefined;if(initiative.order[0]==="enemy"){const techniqueGuard=n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?2:n.activeTechnique==="Iron Guard"&&n.weapon==="iron-staff"?3:0;const armor=effectiveEquipment(n,n.armor);const conditionDefensePenalty=n.combat.playerEffects.reduce((sum,effect)=>sum+effect.defensePenalty,0);const playerArmorClass=calculateCombatArmorClass({dexterityScore:Math.max(1,Math.min(30,n.agility+5)),armorBonus:armor.defenseBonus,techniqueBonus:techniqueGuard,conditionPenalty:conditionDefensePenalty});const strike=resolveWeaponStrike({seed:n.seed,attackModifier:Math.max(0,stats.attack-5),targetArmorClass:playerArmorClass,damageDice:"1d6",damageModifier:Math.max(1,Math.floor(stats.attack/2))});n.seed=strike.nextSeed;n.health=Math.max(0,n.health-strike.damage);if(strike.damage>0)n.equipmentDurability[n.armor]=Math.max(0,n.equipmentDurability[n.armor]-1);openingAttack={roll:strike.attack.selected,dice:strike.attack.dice.map(die=>die.value),mode:strike.attack.mode,modifier:strike.attack.modifier,total:strike.attack.total,difficulty:playerArmorClass,success:strike.hit,damage:strike.damage,damageDice:strike.damageRolls,critical:strike.criticalHit};if(n.health===0)n.combat.deathSaves={successes:0,failures:0,status:"dying"};}const firstActor=initiative.order[0]==="enemy"?encounter:"you";const message=initiative.order[0]==="enemy"?`${encounter} wins initiative and attacks before you can act. Opening strike: ${openingAttack?.roll??"—"} + ${openingAttack?.modifier??0} = ${openingAttack?.total??"—"} vs AC ${openingAttack?.difficulty??"—"}; ${openingAttack?.damage??0} damage.`:`You win initiative. ${encounter} waits for your move.`;return {save:record(n,"Encounter",`You face ${encounter}. Initiative: ${n.combat.playerInitiative} vs ${n.combat.enemyInitiative}. ${firstActor} act first.`),message,ok:true,initiative:n.combat.initiativeOrder,openingAttack};}
export function combatTurn(s:Save,move:"attack"|"technique"|"guard"|"dodge"|"use-healing-pill"|"use-qi-pill"|"flee"|"death-save"){if(!s.combat)return {save:s,message:"You are not in combat.",ok:false};if(s.combat.enemies&&s.combat.enemies.length>1&&move!=="death-save"&&move!=="flee")return combatTurnMulti(s,move);const n=structuredClone(s),fight=n.combat!;if(n.health<=0&&move!=="death-save"&&move!=="flee")return {save:s,message:"You are at 0 HP. Roll a death saving throw or retreat from the encounter.",ok:false};if((move==="attack"||move==="technique")&&(fight.distanceFt??5)>5)return {save:s,message:"You are outside melee reach. Move within 5 feet before attacking.",ok:false};if(move==="death-save"){if(n.health>0||!fight.deathSaves||fight.deathSaves.status!=="dying")return {save:s,message:"You are not currently making death saves.",ok:false};const deathSave=resolveDeathSavingThrow(n.seed,fight.deathSaves.successes,fight.deathSaves.failures);n.seed=deathSave.nextSeed;fight.deathSaves={successes:deathSave.successes,failures:deathSave.failures,status:deathSave.status};if(deathSave.status==="conscious"){n.health=deathSave.hitPointsGained;delete fight.deathSaves;return {save:record(n,"Death save · natural 20","A natural 20 restores 1 HP. You regain consciousness and may continue the encounter."),message:"Natural 20. You regain consciousness with 1 HP.",ok:true,deathSave};}if(deathSave.status==="stable"){n.combat=null;n.flags=[...new Set([...n.flags,"character-stabilized"])];return {save:record(n,"Stabilized","Three successful death saves stabilize you at 0 HP. You need healing to recover."),message:"Stable. You remain at 0 HP and need healing.",ok:true,deathSave};}if(deathSave.status==="dead"){n.combat=null;n.flags=[...new Set([...n.flags,"character-permanently-dead"])];return {save:record(n,"Character death","Three failed death saves end this character journey permanently."),message:"Three failed death saves. This character has permanently died.",ok:true,deathSave};}return {save:record(n,"Death save","Death save "+deathSave.roll+": "+deathSave.successes+" successes and "+deathSave.failures+" failures."),message:"Death save "+deathSave.roll+". "+deathSave.successes+" successes, "+deathSave.failures+" failures.",ok:true,deathSave};}let attackSummary:{roll:number;dice:number[];mode:"normal"|"advantage"|"disadvantage";modifier:number;total:number;difficulty:number;success:boolean;critical:boolean;damage:number;damageRolls:number[]}|undefined;let conditionSave:{roll:number;modifier:number;total:number;difficulty:number;success:boolean;ability:string}|undefined;if(move==="flee"){n.combat=null;n.stamina=Math.max(0,n.stamina-10);return {save:record(n,"Retreat","You disengage and retreat from the encounter."),message:"You escaped, but lost 10 stamina.",ok:true};}
if(move==="technique"&&!n.techniques.includes(n.activeTechnique))return {save:s,message:"You have not learned the equipped technique.",ok:false};if(move==="use-healing-pill"){if(n.inventory.healingPill<1)return {save:s,message:"You have no Healing Pills.",ok:false};const maximum=deriveStats(n).maxHealth;if(n.health>=maximum)return {save:s,message:"Your health is already full.",ok:false};n.inventory.healingPill--;n.health=Math.min(maximum,n.health+35);}if(move==="use-qi-pill"){if(n.inventory.qiPill<1)return {save:s,message:"You have no Qi Pills.",ok:false};const maximum=deriveStats(n).maxQi;if(n.qi>=maximum)return {save:s,message:"Your Qi is already full.",ok:false};n.inventory.qiPill--;n.qi=Math.min(maximum,n.qi+30);}if(move==="attack"||move==="technique"){const techniqueCost=move==="technique"?(n.activeTechnique==="Iron Palm"||n.activeTechnique==="Rising Spear"?8:n.activeTechnique==="Iron Guard"?7:6):6;if(n.stamina<techniqueCost)return {save:s,message:`You need ${techniqueCost} stamina to attack.`,ok:false};n.stamina-=techniqueCost;const weapon=effectiveEquipment(n,n.weapon);const derived=deriveStats(n);const attackSkill=n.activeTechnique==="Iron Palm"?"unarmed":n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?"footwork":n.activeTechnique==="Rising Spear"||n.weapon==="bamboo-spear"?"polearms":n.activeTechnique==="Iron Guard"||n.weapon==="iron-staff"?"staff":"swordsmanship";const masteryLevel=n.skills[attackSkill].level;const characterProficiency=proficiencyBonus(Math.max(1,Math.min(20,n.level)));const skillBonus=masteryLevel>=5?characterProficiency*2:masteryLevel>=1?characterProficiency:0;const conditionAttackPenalty=fight.playerEffects.reduce((sum,effect)=>sum+effect.attackPenalty,0);const techniqueBonus=move!=="technique"?0:n.activeTechnique==="Iron Palm"?4:n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?1:n.activeTechnique==="Rising Spear"&&n.weapon==="bamboo-spear"?4:n.activeTechnique==="Iron Guard"&&n.weapon==="iron-staff"?1:0;const profile=WEAPON_PROFILES[n.weapon];const feintKey=`combat-advantage-next-attack:${fight.round}`;const feintAdvantage=n.flags.includes(feintKey);if(feintAdvantage)n.flags=n.flags.filter(flag=>flag!==feintKey);const bossOpening=fight.enemy==="Iron-Tusk Boar King"&&n.flags.includes("boar-king-opening")&&!n.flags.includes("boar-king-opening-used");if(bossOpening)n.flags=[...n.flags.filter(flag=>flag!=="boar-king-opening"),"boar-king-opening-used"];const strike=resolveWeaponStrike({seed:n.seed,attackModifier:derived.attackModifier+weapon.accuracyBonus+skillBonus-conditionAttackPenalty,targetArmorClass:fight.enemyDefense,damageDice:profile.damageDice,damageModifier:Math.floor(n.strength/2)+weapon.damageBonus+techniqueBonus,mode:feintAdvantage||bossOpening?"advantage":"normal"});n.seed=strike.nextSeed;const roll=strike.attack.selected;const total=strike.attack.total;const hit=strike.hit;attackSummary={roll,dice:strike.attack.dice.map(die=>die.value),mode:strike.attack.mode,modifier:strike.attack.modifier,total,difficulty:fight.enemyDefense,success:hit,critical:strike.criticalHit,damage:strike.damage,damageRolls:[...strike.damageRolls]};const damage=strike.damage;fight.enemyHealth=Math.max(0,fight.enemyHealth-damage);n.equipmentDurability[n.weapon]=Math.max(0,n.equipmentDurability[n.weapon]-1);progressSkill(n,attackSkill,10);if(fight.enemyHealth===0){n.combat=null;n.coins+=12;n.reputation+=2;if(fight.enemy==="Outer Disciple"&&n.place==="sect"){advanceQuest(n,"sect-duel");n.factionStanding["azure-sect"]=Math.min(100,n.factionStanding["azure-sect"]+1);}if(fight.enemy==="Bamboo Bandit"&&n.place==="forest"){const territory=n.territories.forest;territory.pressure=Math.max(0,territory.pressure-8);territory.stability=100-territory.pressure;territory.contested=territory.pressure>=60;n.factionStanding.willowbank=Math.min(100,n.factionStanding.willowbank+2);n.factionStanding["bamboo-bandits"]=Math.max(-100,n.factionStanding["bamboo-bandits"]-2);}if(fight.enemy==="Iron-Tusk Boar King"){n.flags=[...new Set([...n.flags,"boar-king-defeated","lin-rescued"])];n.progress.herbalist="ending-safe";n.relations.lin=Math.max(20,n.relations.lin??0);n.npcStates.lin.affinity=Math.max(20,n.npcStates.lin.affinity);n.npcStates.lin.trust=Math.max(10,n.npcStates.lin.trust);n.npcStates.lin.memories=[...n.npcStates.lin.memories,"rescued-from-iron-tusk-boar-king"].slice(-100);n.npcStates.lin.lastInteractionDay=n.day;n.factionStanding.willowbank=Math.min(100,n.factionStanding.willowbank+2);}const victoryText=fight.enemy==="Iron-Tusk Boar King"?"The Iron-Tusk Boar King collapses. The path is clear. Lin Zhaoyu can leave the shrine; you must escort him back to Willowbank.":`You defeat ${fight.enemy} and recover 12 coins.`;return {save:record(n,"Victory",victoryText),message:`Victory. You gained 12 coins. Attack roll ${roll} = ${total}; damage ${damage}. ${fight.enemy==="Iron-Tusk Boar King"?"Campaign objective updated: escort Lin Zhaoyu to Willowbank.":""}`,ok:true,attack:attackSummary,conditionSave};}}
const techniqueGuard=n.activeTechnique==="Flowing Step"||n.activeTechnique==="Silent Step"?2:n.activeTechnique==="Iron Guard"&&n.weapon==="iron-staff"?3:0;const armor=effectiveEquipment(n,n.armor);const conditionDefensePenalty=fight.playerEffects.reduce((sum,effect)=>sum+effect.defensePenalty,0);const playerArmorClass=calculateCombatArmorClass({dexterityScore:Math.max(1,Math.min(30,n.agility+5)),armorBonus:armor.defenseBonus,techniqueBonus:techniqueGuard,conditionPenalty:conditionDefensePenalty});const guardingThisTurn=move==="guard"||fight.guarding;const enemyStrike=resolveWeaponStrike({seed:n.seed,attackModifier:Math.max(0,fight.enemyAttack-5),targetArmorClass:playerArmorClass+(guardingThisTurn?4:0),damageDice:"1d6",damageModifier:Math.max(1,Math.floor(fight.enemyAttack/2)),mode:guardingThisTurn||move==="dodge"?"disadvantage":"normal"});n.seed=enemyStrike.nextSeed;const playerDamage=move==="guard"?0:enemyStrike.damage;if(move==="guard")fight.guarding=true;else fight.guarding=false;if(move!=="guard"&&playerDamage>0)n.equipmentDurability[n.armor]=Math.max(0,n.equipmentDurability[n.armor]-1);
let statusDamage=0;if(fight.enemyHealth>0){n.health=Math.max(0,n.health-playerDamage);const enemyCondition=enemyCatalog[fight.enemy]??enemyCatalog["Bamboo Bandit"];if(fight.round%enemyCondition.conditionEvery===0&&!fight.playerEffects.some(effect=>effect.id===enemyCondition.condition)){const abilityScores={strength:Math.max(1,Math.min(30,n.strength+5)),dexterity:Math.max(1,Math.min(30,n.agility+5)),constitution:Math.max(1,Math.min(30,n.constitution+5)),intelligence:Math.max(1,Math.min(30,n.perception+5)),wisdom:Math.max(1,Math.min(30,n.spirit+5)),charisma:Math.max(1,Math.min(30,n.charisma+5))};const savingThrow=resolveSavingThrow({seed:n.seed,scores:abilityScores,ability:enemyCondition.conditionAbility,difficultyClass:enemyCondition.conditionDc,characterLevel:Math.max(1,Math.min(20,n.level)),bonus:fight.guarding?2:0});n.seed=savingThrow.nextSeed;conditionSave={roll:savingThrow.selected,modifier:savingThrow.modifier,total:savingThrow.total,difficulty:enemyCondition.conditionDc,success:savingThrow.success,ability:enemyCondition.conditionAbility};if(!savingThrow.success){const definition=conditionCatalog[enemyCondition.condition];fight.playerEffects.push({id:enemyCondition.condition,remaining:definition.duration,damage:definition.damage,attackPenalty:definition.attackPenalty,defensePenalty:definition.defensePenalty});}}statusDamage=fight.playerEffects.reduce((sum,effect)=>sum+effect.damage,0);n.health=Math.max(0,n.health-statusDamage);fight.playerEffects=fight.playerEffects.map(effect=>({...effect,remaining:effect.remaining-1})).filter(effect=>effect.remaining>0);fight.movementRemaining=30;fight.enemyReactionAvailable=true;fight.round++;if(n.health===0){fight.deathSaves={successes:0,failures:0,status:"dying"};return {save:record(n,"Dying","You fall to 0 HP. Your next combat action must be a death saving throw."),message:"You are at 0 HP. Roll a death saving throw.",ok:true,deathSaveRequired:true};}}
return {save:record(n,move==="guard"?"Defensive stance":"Combat exchange",move==="guard"?`You brace for the next strike. ${fight.enemy} remains at ${fight.enemyHealth} health.`:`You ${move==="attack"?"strike":"act"}, dealing with the enemy's counterattack. ${fight.enemy} has ${fight.enemyHealth} health.`),message:(move==="guard"?`You guard against the next strike.${statusDamage?` Conditions deal ${statusDamage} damage.`:""}`:`Enemy counterattacks for ${playerDamage}.${statusDamage?` Conditions deal ${statusDamage} damage.`:""} Attack roll ${attackSummary?.roll??"not made"} = ${attackSummary?.total??"—"}; your strike dealt ${attackSummary?.damage??0} damage.`)+(conditionSave?` ${conditionSave.ability} save ${conditionSave.roll} ${conditionSave.modifier>=0?"+":""}${conditionSave.modifier} = ${conditionSave.total} against DC ${conditionSave.difficulty}: ${conditionSave.success?"success":"failure"}.`:""),ok:true,attack:attackSummary,enemyAttack:{roll:enemyStrike.attack.selected,dice:enemyStrike.attack.dice.map(die=>die.value),mode:enemyStrike.attack.mode,modifier:enemyStrike.attack.modifier,total:enemyStrike.attack.total,difficulty:playerArmorClass+(guardingThisTurn?4:0),success:enemyStrike.hit,damage:playerDamage,damageDice:enemyStrike.damageRolls,critical:enemyStrike.criticalHit},conditionSave};}

export type Attribute="strength"|"agility"|"constitution"|"perception"|"spirit"|"charisma";
export type DerivedStats={maxHealth:number;maxStamina:number;maxQi:number;attackModifier:number;defenseModifier:number;evasionModifier:number;initiative:number;checkModifiers:Record<Attribute,number>};
export function deriveStats(s:Pick<Save,Attribute>):DerivedStats{
const modifier=(attribute:Attribute)=>Math.floor((s[attribute]-5)/2);
return {maxHealth:80+s.constitution*4,maxStamina:80+s.agility*4,maxQi:80+s.spirit*4,attackModifier:modifier("strength"),defenseModifier:modifier("constitution"),evasionModifier:modifier("agility"),initiative:s.agility,checkModifiers:{strength:modifier("strength"),agility:modifier("agility"),constitution:modifier("constitution"),perception:modifier("perception"),spirit:modifier("spirit"),charisma:modifier("charisma")}};
}
export function attemptCheck(s:Save,attribute:Attribute,difficulty:number){const n=structuredClone(s);n.seed=(n.seed*48271)%2147483647;const roll=Math.floor(n.seed/2147483647*20)+1;const skillModifier=attribute==="perception"?n.skills.perception.level:0;const modifier=deriveStats(n).checkModifiers[attribute]+skillModifier;const total=roll+modifier;const success=total>=difficulty;const title=`${attribute[0].toUpperCase()+attribute.slice(1)} check`;const detail=`D20 ${roll} ${modifier>=0?"+":""}${modifier} = ${total} against DC ${difficulty}: ${success?"success":"failure"}.`;return {save:record(n,title,detail),message:detail,ok:success,roll,total,difficulty,success};}

const tabletopMastery: Record<TabletopSkill, SkillId> = {
  acrobatics: "footwork",
  "animal-handling": "perception",
  arcana: "cultivation",
  athletics: "unarmed",
  deception: "social",
  history: "perception",
  insight: "social",
  intimidation: "social",
  investigation: "perception",
  medicine: "herbalism",
  nature: "herbalism",
  perception: "perception",
  performance: "social",
  persuasion: "social",
  religion: "cultivation",
  "sleight-of-hand": "footwork",
  stealth: "footwork",
  survival: "perception",
};

/** Resolve a tabletop skill check against the character's existing wuxia attributes and mastery. */
export function attemptSkillCheck(s: Save, skill: TabletopSkill, difficultyClass: number, mode: RollMode = "normal") {
  const n = structuredClone(s);
  // Existing Atom attributes use 5 as their zero-modifier baseline. Adding five
  // adapts them to the tabletop 10-point baseline without changing saved data.
  const scores = {
    strength: n.strength + 5,
    dexterity: n.agility + 5,
    constitution: n.constitution + 5,
    intelligence: n.spirit + 5,
    wisdom: n.perception + 5,
    charisma: n.charisma + 5,
  };
  const mastery = n.skills[tabletopMastery[skill]].level;
  const result = resolveSkillCheck({
    seed: n.seed,
    scores,
    skill,
    difficultyClass,
    characterLevel: Math.min(20, Math.max(1, n.level)),
    proficient: mastery >= 2,
    expertise: mastery >= 5,
    mode,
  });
  n.seed = result.nextSeed;
  const label = skill.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
  const diceText = result.dice.map((die) => die.value).join(" / ");
  const detail = `${label} check: d20 ${diceText} (${mode}), ${result.modifier >= 0 ? "+" : ""}${result.modifier} = ${result.total} against DC ${difficultyClass}: ${result.success ? "success" : "failure"}.`;
  return {
    save: record(n, `${label} check`, detail),
    message: detail,
    ok: result.success,
    roll: result.selected,
    dice: result.dice,
    mode: result.mode,
    modifier: result.modifier,
    total: result.total,
    difficulty: result.difficultyClass,
    success: result.success,
    critical: result.critical,
  };
}


export const manualCatalog:Record<ManualId,{name:string;description:string;technique:string;requiredSkill:SkillId;requiredLevel:number;cost:number;weapon?:EquipmentId}>={
"rising-spear-manual":{name:"Spear Ascension Manual",description:"A sequence of thrusts that turns reach into decisive force.",technique:"Rising Spear",requiredSkill:"polearms",requiredLevel:2,cost:40,weapon:"bamboo-spear"},
"iron-guard-manual":{name:"Iron Guard Manual",description:"A staff defense that redirects force instead of absorbing it.",technique:"Iron Guard",requiredSkill:"staff",requiredLevel:2,cost:45,weapon:"iron-staff"},
"silent-step-manual":{name:"Silent Step Manual",description:"A footwork method for changing distance without telegraphing intent.",technique:"Silent Step",requiredSkill:"footwork",requiredLevel:2,cost:35}
};
export function purchaseManual(s:Save,id:ManualId){if(s.place!=="market")return {save:s,message:"Martial manuals are sold at the South Gate Market.",ok:false};if(s.manuals.includes(id))return {save:s,message:"You already own this manual.",ok:false};const manual=manualCatalog[id];if(s.coins<manual.cost)return {save:s,message:"Not enough coins to purchase this manual.",ok:false};const n=structuredClone(s);n.coins-=manual.cost;n.manuals.push(id);return {save:record(n,"Manual purchased","You acquire "+manual.name+"."),message:manual.name+" purchased.",ok:true};}
export function learnManual(s:Save,id:ManualId){const manual=manualCatalog[id];if(!s.manuals.includes(id))return {save:s,message:"You do not own this manual.",ok:false};if(s.techniques.includes(manual.technique))return {save:s,message:"You have already learned this technique.",ok:false};if(s.skills[manual.requiredSkill].level<manual.requiredLevel)return {save:s,message:manual.name+" requires "+skillCatalog[manual.requiredSkill].name+" level "+manual.requiredLevel+".",ok:false};const n=structuredClone(s);n.techniques.push(manual.technique);return {save:record(n,"Technique learned","You master "+manual.technique+" from "+manual.name+"."),message:"Technique learned: "+manual.technique+".",ok:true};}
export function equipTechnique(s:Save,technique:string){if(!s.techniques.includes(technique))return {save:s,message:"You have not learned that technique.",ok:false};const manual=Object.values(manualCatalog).find(entry=>entry.technique===technique);if(manual&&s.skills[manual.requiredSkill].level<manual.requiredLevel)return {save:s,message:technique+" requires "+skillCatalog[manual.requiredSkill].name+" level "+manual.requiredLevel+".",ok:false};if(manual?.weapon&&s.weapon!==manual.weapon)return {save:s,message:technique+" requires "+equipmentCatalog[manual.weapon].name+".",ok:false};const n={...s,activeTechnique:technique};return {save:record(n,"Technique equipped",`You ready ${technique}.`),message:`Equipped ${technique}.`,ok:true};}

export function craftItem(s:Save,item:"healingPill"|"qiPill"){if(s.place!=="market")return {save:s,message:"Crafting is only available at the South Gate Market.",ok:false};const n=structuredClone(s);const recipe=item==="healingPill"?{herb:2}:{herb:1,spiritGrass:1};for(const [key,amount] of Object.entries(recipe) as [Item,number][]){if(n.inventory[key]<amount)return {save:s,message:`Missing ingredients: ${amount} ${key} required.`,ok:false};}for(const [key,amount] of Object.entries(recipe) as [Item,number][])n.inventory[key]-=amount;n.inventory[item]++;progressSkill(n,"herbalism",15);if(item==="healingPill")advanceQuest(n,"herbalist-brew");advanceWorldTime(n,30);const name=item==="healingPill"?"Healing Pill":"Qi Pill";return {save:record(n,"Medicine crafted",`You craft one ${name} at the market.`),message:`${name} crafted.`,ok:true};}
export function consumeMedicine(s:Save,item:"healingPill"|"qiPill"){if(s.inventory[item]<1)return {save:s,message:"You do not have this medicine.",ok:false};const n=structuredClone(s);const derived=deriveStats(n);if(item==="healingPill"&&n.health>=derived.maxHealth)return {save:s,message:"Your health is already full.",ok:false};if(item==="qiPill"&&n.qi>=derived.maxQi)return {save:s,message:"Your Qi is already full.",ok:false};n.inventory[item]--;if(item==="healingPill")n.health=Math.min(derived.maxHealth,n.health+35);else n.qi=Math.min(derived.maxQi,n.qi+30);const name=item==="healingPill"?"Healing Pill":"Qi Pill";return {save:record(n,"Medicine used",`You consume one ${name}.`),message:`${name} used.`,ok:true};}

export type QuestReward={coins:number;reputation:number;qi?:number;items?:Partial<Record<Item,number>>};
export const questDefinitions:Record<QuestId,{title:string;description:string;target:number;reward:QuestReward;prerequisite?:QuestId}>={
"herbalist-supply":{title:"Medicine for the Village",description:"Gather 3 healing herbs for the village herbalist.",target:3,reward:{coins:25,reputation:5}},
"herbalist-brew":{title:"Prepare Village Medicine",description:"Craft 2 Healing Pills for the village herbalist.",target:2,reward:{coins:40,reputation:10},prerequisite:"herbalist-supply"},
"disciple-training":{title:"Discipline of the Body",description:"Complete 3 martial training sessions.",target:3,reward:{coins:20,reputation:8}},
"sect-duel":{title:"Prove the Outer Court",description:"Win 2 sparring encounters against outer disciples.",target:2,reward:{coins:35,reputation:15},prerequisite:"disciple-training"},
"shrine-survey":{title:"Survey Longmen Grottoes",description:"Travel to the Longmen Grottoes.",target:1,reward:{coins:30,reputation:10}},
"shrine-inscription":{title:"Record the Longmen Inscription",description:"Study or copy the inscription inside the ruined shrine.",target:1,reward:{coins:50,reputation:15},prerequisite:"shrine-survey"}
};
function advanceQuest(s:Save,id:QuestId,amount=1){const q=s.quests[id];if(q.accepted&&!q.claimed)q.progress=Math.min(questDefinitions[id].target,q.progress+amount);}
export function questReward(s:Save,id:QuestId):QuestReward{if(id==="sect-duel"&&s.flags.includes("azure-recognized"))return {coins:55,reputation:20};if(id==="sect-duel"&&s.flags.includes("azure-noticed"))return {coins:35,reputation:10};if(id==="shrine-inscription"&&s.flags.includes("studied-inscription"))return {coins:25,reputation:15,qi:15};if(id==="shrine-inscription"&&s.flags.includes("copied-inscription"))return {coins:45,reputation:15,items:{spiritGrass:1}};return questDefinitions[id].reward;}
export function acceptQuest(s:Save,id:QuestId){if(s.place!=="village"&&s.place!=="market")return {save:s,message:"Quest board access is available in the village and market.",ok:false};const q=s.quests[id];if(q.accepted||q.claimed)return {save:s,message:"This quest is already accepted or completed.",ok:false};const prerequisite=questDefinitions[id].prerequisite;if(prerequisite&&!s.quests[prerequisite].claimed)return {save:s,message:"Complete "+questDefinitions[prerequisite].title+" first.",ok:false};const n=structuredClone(s);n.quests[id].accepted=true;return {save:record(n,"Quest accepted",questDefinitions[id].title),message:`Accepted: ${questDefinitions[id].title}.`,ok:true};}
export function claimQuest(s:Save,id:QuestId){const q=s.quests[id],definition=questDefinitions[id],reward=questReward(s,id);if(!q.accepted||q.claimed||q.progress<definition.target)return {save:s,message:"Quest objectives are not complete.",ok:false};const n=structuredClone(s);n.quests[id].claimed=true;n.coins+=reward.coins;n.reputation+=reward.reputation;if(reward.qi)n.qi=Math.min(deriveStats(n).maxQi,n.qi+reward.qi);for(const [item,amount] of Object.entries(reward.items??{}) as [Item,number][])n.inventory[item]+=amount;return {save:record(n,"Quest reward claimed",`Completed ${definition.title}. Received ${reward.coins} coins and ${reward.reputation} reputation.`),message:`Quest completed: ${definition.title}. Rewards claimed.`,ok:true};}

export const equipmentCatalog:Record<EquipmentId,{name:string;slot:"weapon"|"armor";cost:number;accuracyBonus:number;damageBonus:number;defenseBonus:number;description:string}>={
"wooden-sword":{name:"Training Sword",slot:"weapon",cost:0,accuracyBonus:0,damageBonus:1,defenseBonus:0,description:"A balanced wooden blade for basic forms."},
"iron-sword":{name:"Iron Jian",slot:"weapon",cost:60,accuracyBonus:1,damageBonus:3,defenseBonus:0,description:"A properly forged straight sword."},
"bamboo-spear":{name:"Bamboo Spear",slot:"weapon",cost:45,accuracyBonus:2,damageBonus:2,defenseBonus:0,description:"A light spear with reliable reach and quick recovery."},
"iron-staff":{name:"Iron Staff",slot:"weapon",cost:70,accuracyBonus:0,damageBonus:4,defenseBonus:0,description:"A balanced iron staff that rewards precise control."},
"traveler-vest":{name:"Traveler's Vest",slot:"armor",cost:0,accuracyBonus:0,damageBonus:0,defenseBonus:1,description:"Padded travel clothing with modest protection."},
"iron-vest":{name:"Iron-thread Vest",slot:"armor",cost:50,accuracyBonus:0,damageBonus:0,defenseBonus:4,description:"Reinforced cloth with concealed iron-thread plates."},
"leather-coat":{name:"Treated Leather Coat",slot:"armor",cost:45,accuracyBonus:0,damageBonus:0,defenseBonus:2,description:"Layered leather that balances flexibility and protection."},
"scale-vest":{name:"Steel Scale Vest",slot:"armor",cost:90,accuracyBonus:0,damageBonus:0,defenseBonus:5,description:"Overlapping metal scales offering strong protection at added weight."}
};
export function purchaseEquipment(s:Save,id:EquipmentId){const item=equipmentCatalog[id];if(s.place!=="market")return {save:s,message:"Equipment can only be purchased at the South Gate Market.",ok:false};if(s.ownedEquipment.includes(id))return {save:s,message:"You already own this equipment.",ok:false};if(s.coins<item.cost)return {save:s,message:`You need ${item.cost} coins.`,ok:false};const n=structuredClone(s);n.coins-=item.cost;n.ownedEquipment.push(id);n.equipmentDurability[id]=100;return {save:record(n,"Equipment purchased",`You purchase ${item.name}.`),message:`${item.name} purchased.`,ok:true};}
export function effectiveEquipment(s:Save,id:EquipmentId){const item=equipmentCatalog[id],durability=s.equipmentDurability[id]??0,scale=Math.max(0,Math.min(100,durability))/100;return {...item,accuracyBonus:Math.round(item.accuracyBonus*scale),damageBonus:Math.round(item.damageBonus*scale),defenseBonus:Math.round(item.defenseBonus*scale),durability};}
export function equipmentRepairCost(s:Save,id:EquipmentId):number{const durability=s.equipmentDurability[id]??0;if(durability>=100)return 0;return Math.max(1,Math.ceil((100-durability)*Math.max(1,equipmentCatalog[id].cost)/100));}
export function repairEquipment(s:Save,id:EquipmentId){if(s.place!=="market")return {save:s,message:"Equipment can only be repaired at the South Gate Market.",ok:false};if(!s.ownedEquipment.includes(id))return {save:s,message:"You do not own this equipment.",ok:false};const cost=equipmentRepairCost(s,id);if(cost===0)return {save:s,message:"This equipment is already in good condition.",ok:false};if(s.coins<cost)return {save:s,message:"Not enough coins to repair this equipment.",ok:false};const n=structuredClone(s);n.coins-=cost;n.equipmentDurability[id]=100;const message=equipmentCatalog[id].name+" repaired. You paid "+cost+" coins.";return {save:record(n,"Equipment repaired",message),message,ok:true};}
export function equipEquipment(s:Save,id:EquipmentId){if(!s.ownedEquipment.includes(id))return {save:s,message:"You do not own this equipment.",ok:false};const item=equipmentCatalog[id];if(item.slot==="weapon"){const manual=Object.values(manualCatalog).find(entry=>entry.technique===s.activeTechnique);if(manual?.weapon&&manual.weapon!==id)return {save:s,message:"Equip "+equipmentCatalog[manual.weapon].name+" or change your active technique first.",ok:false};}const n={...s,[item.slot]:id};return {save:record(n,"Equipment changed",`You equip ${item.name}.`),message:`${item.name} equipped.`,ok:true};}
