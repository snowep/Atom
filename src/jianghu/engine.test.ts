import assert from "node:assert/strict";
import { defaultCharacterParts, restoreCharacterParts } from "./character-assets";
import { DEFAULT_PLAYER_AGE_YEARS, GAME_MINUTES_PER_YEAR, getCharacterAgeYears } from "./character-lifecycle";
import type { Place, Save } from "./engine";import test from "node:test";import {action,advanceWorldTime,attemptSkillCheck,begin,decide,enemyCatalog,factionCatalog,fresh,freshTerritories,interactWithNpc,npcsAtLocation,restore,restoreTerritories,questDefinitions,questReward,worldPhase,places,purchaseCosmetic,equipCosmetic,deriveStats,cosmeticCatalog,gatherStockRemaining,npcCatalog,combatTurn,cultivationYieldForHour,npcIdentityKnown,startCombat,moveInCombat,selectCombatTarget} from "./engine";
test("all NPCs have distinct authored personal names",()=>{const names=Object.values(npcCatalog).map(npc=>npc.name);assert.equal(names.length,15);assert.equal(new Set(names).size,15);assert.ok(names.every(name=>name.trim().split(/\s+/).length>=2));});
test("fresh save starts in Willowbank with a derived young-adult life baseline",()=>{
  const save=fresh("Tester");
  assert.equal(save.name,"Tester");
  assert.equal(save.place,"village");
  assert.equal(getCharacterAgeYears(save.birthGameMinute,save.livingWorld.worldMinute),DEFAULT_PLAYER_AGE_YEARS);
  assert.equal(save.lifeStage,"young-adult");
  assert.equal(save.version,19);
});
test("fresh world seeds canonical NPC identities separately from enemy archetypes and wildlife",()=>{
  const save=fresh();
  for(const id of Object.keys(npcCatalog)) assert.equal(save.livingWorld.actors[id]?.kind,"npc",id+" must retain its runtime NPC identity");
  for(const id of ["entity:bamboo-bandit","entity:outer-disciple","entity:wild-boar-encounter","entity:shrine-wraith","entity:river-thug","entity:mountain-wolf","entity:mine-raider","entity:grove-warden"]) assert.ok(save.livingWorld.actors[id],"missing namespaced living entity actor: "+id);
  assert.equal(save.livingWorld.actors["outer-disciple"]?.kind,"npc");
  assert.equal(save.livingWorld.actors["entity:outer-disciple"]?.kind,"faction-agent");
  for(const id of ["wildlife:mountain-deer","wildlife:wild-hare","wildlife:mountain-pheasant","wildlife:river-carp","wildlife:wild-boar"]) assert.equal(save.livingWorld.actors[id]?.kind,"wildlife");
  assert.ok(save.livingWorld.actors["iron-tusk-boar-king"]);
  assert.equal(save.livingWorld.actors["lin-shun"]?.status,"dead");
  assert.ok(save.livingWorld.actors["lin-wei"]);
  assert.ok(save.livingWorld.actors["chen-xia"]);
  assert.equal(save.livingWorld.actors.herbalist?.relationships.lin,88);
  assert.equal(save.livingWorld.actors.lin?.relationships.grandmother,94);
  assert.equal(save.version,19);
});
test("save restores its birth tick and derived life stage",()=>{
  const save=fresh("Stable Age");
  const restored=restore(JSON.stringify(save));
  assert.equal(restored?.birthGameMinute,save.birthGameMinute);
  assert.equal(restored?.lifeStage,save.lifeStage);
  assert.equal(restored&&getCharacterAgeYears(restored.birthGameMinute,restored.livingWorld.worldMinute),DEFAULT_PLAYER_AGE_YEARS);
  assert.equal(restore("{bad"),null);
});

test("v17 saves receive a deterministic age baseline without losing progression",()=>{
  const legacy={...fresh("Legacy Disciple"),version:17,day:12,hour:14,minute:30,coins:123,inventory:{...fresh().inventory,herb:9},completed:["old-quest"]} as Record<string,unknown>;
  delete legacy.birthGameMinute;
  delete legacy.lifeStage;
  const restored=restore(JSON.stringify(legacy));
  assert.ok(restored);
  assert.equal(restored.version,19);
  assert.equal(getCharacterAgeYears(restored.birthGameMinute,restored.livingWorld.worldMinute),DEFAULT_PLAYER_AGE_YEARS);
  assert.equal(restored.birthGameMinute,restored.livingWorld.worldMinute-DEFAULT_PLAYER_AGE_YEARS*GAME_MINUTES_PER_YEAR);
  assert.equal(restored.coins,123);
  assert.equal(restored.inventory.herb,9);
  assert.deepEqual(restored.completed,["old-quest"]);
  assert.equal(restored.lifeStage,"young-adult");
});
test("travel only works along connected paths",()=>{const s=fresh();assert.equal(action(s,{type:"travel",place:"shrine"}).ok,false);assert.equal(action(s,{type:"travel",place:"forest"}).save.place,"forest");});
test("gathering is restricted by location",()=>{const s=fresh();assert.equal(action(s,{type:"gather",item:"spiritGrass"}).ok,false);});
test("herb gathering consumes finite local stock and refreshes on the next in-game day",()=>{
  const initial={...fresh(),place:"forest" as const,seed:10000,hour:8,minute:0};
  const gathered=action(initial,{type:"gather",item:"herb"});
  assert.equal(gathered.ok,true);
  assert.equal(gatherStockRemaining(gathered.save,"herb"),3);
  const stockKey=`gather-stock:forest:herb:${gathered.save.day}`;
  const depleted={...gathered.save,progress:{...gathered.save.progress,[stockKey]:"4"}};
  const blocked=action(depleted,{type:"gather",item:"herb"});
  assert.equal(blocked.ok,false);
  assert.equal(blocked.save,depleted);
  assert.match(blocked.message,/No herb remains/);
  assert.equal(gatherStockRemaining({...depleted,day:depleted.day+1},"herb"),4);
});
test("story checks automatically apply preparation, rushed approach and fatigue",()=>{
  const prepared={...fresh(),place:"forest" as const,progress:{...fresh().progress,herbalist:"trail"},flags:["heard-woodcutter"]};
  const advantage=decide(prepared,"herbalist","careful");
  assert.equal(advantage.mode,"advantage");
  assert.equal(advantage.dice?.length,2);

  const rushed={...prepared,flags:["searched-without-rumour"]};
  const disadvantage=decide(rushed,"herbalist","careful");
  assert.equal(disadvantage.mode,"disadvantage");
  assert.equal(disadvantage.dice?.length,2);

  const exhausted={...prepared,flags:[],stamina:10};
  const fatiguePenalty=decide(exhausted,"herbalist","careful");
  assert.equal(fatiguePenalty.mode,"disadvantage");

  const cancelled={...prepared,flags:["heard-woodcutter","searched-without-rumour"]};
  assert.equal(decide(cancelled,"herbalist","careful").mode,"normal");
});

test("cultivation breaks through at the threshold",()=>{const s=fresh();s.cultivation=96;assert.equal(action(s,{type:"cultivate"}).save.realm,"Qi Gathering");});
test("story decisions persist flags and journal entries",()=>{let s=fresh();s=begin(s,"herbalist").save;s=decide(s,"herbalist","ask").save;assert.ok(s.flags.includes("heard-woodcutter"));assert.equal(s.relations.grandmother,5);assert.equal(s.journal.length,4);assert.equal(s.journal[2]?.title,"Morning Rumors");});
test("stories can only begin at their starting location",()=>{assert.equal(begin(fresh(),"azure").ok,false);});
test("authored story skill checks persist success and failure branches with deterministic dice",()=>{
  const findSeed=(expected:boolean)=>{
    for(let seed=1;seed<10000;seed++){
      const check=attemptSkillCheck({...fresh(),seed},"acrobatics",12);
      if(check.success===expected)return seed;
    }
    throw new Error("Could not find a deterministic skill-check seed.");
  };
  const initial={...fresh(),place:"sect" as const};
  const entry=begin(initial,"azure");
  assert.equal(entry.ok,true);
  const started=decide(entry.save,"azure","trial");
  assert.equal(started.ok,true);

  const success=decide({...started.save,seed:findSeed(true)},"azure","adapt");
  assert.equal(success.ok,true);
  assert.equal(success.success,true);
  assert.equal(success.skill,"acrobatics");
  assert.equal(success.difficulty,12);
  assert.ok(success.dice?.length===1);
  assert.equal(success.save.progress.azure,"accepted");
  assert.ok(success.save.flags.includes("azure-recognized"));
  assert.ok(success.save.journal.some(entry=>entry.text.includes("Acrobatics check:")));

  const failure=decide({...started.save,seed:findSeed(false)},"azure","adapt");
  assert.equal(failure.ok,true);
  assert.equal(failure.success,false);
  assert.equal(failure.save.progress.azure,"noticed");
  assert.ok(failure.save.flags.includes("azure-noticed"));
});

test("repeating a story skill check from the same save produces the same dice and branch",()=>{
  const initial={...fresh(),place:"sect" as const,seed:739391};
  const entry=begin(initial,"azure");
  const started=decide(entry.save,"azure","trial");
  const first=decide(started.save,"azure","adapt");
  const second=decide(started.save,"azure","adapt");
  assert.deepEqual(first.dice,second.dice);
  assert.equal(first.roll,second.roll);
  assert.equal(first.success,second.success);
  assert.equal(first.save.progress.azure,second.save.progress.azure);
  assert.equal(first.save.seed,second.save.seed);
});



test("group encounters roll and preserve individual initiative for every opponent",()=>{
  const result=startCombat(fresh("Group Tester"),["Bamboo Bandit","Wild Boar","River Thug"]);
  assert.equal(result.ok,true);
  assert.equal(result.save.combat?.enemies?.length,3);
  assert.equal(new Set(result.save.combat?.initiativeOrder).size,4);
  assert.ok(result.save.combat?.initiativeOrder?.includes("player"));
  assert.equal(result.save.combat?.initiativeRolls?.length,4);
  assert.equal(result.save.combat?.enemies?.map(enemy=>enemy.name).join("|"),"Bamboo Bandit|Wild Boar|River Thug");
});
test("group combat can select a living target and keeps legacy target fields synchronized",()=>{
  const started=startCombat(fresh(),["Bamboo Bandit","Wild Boar"]).save;
  const second=started.combat!.enemies![1];
  const selected=selectCombatTarget(started,second.id);
  assert.equal(selected.ok,true);
  assert.equal(selected.save.combat?.targetId,second.id);
  assert.equal(selected.save.combat?.enemy,second.name);
  assert.equal(selected.save.combat?.enemyHealth,second.health);
  assert.equal(selected.save.combat?.distanceFt,second.distanceFt);
});
test("group attacks damage the selected opponent and automatically select a surviving target",()=>{
  const base=fresh();
  base.strength=100;
  const started=startCombat(base,["Bamboo Bandit","Wild Boar"]).save;
  const enemies=started.combat!.enemies!;
  const target=selectCombatTarget(started,enemies[1].id).save;
  target.combat!.enemies![1].health=1;
  target.combat!.enemyHealth=1;
  const result=combatTurn(target,"attack");
  assert.equal(result.ok,true);
  assert.equal(result.save.combat?.enemies?.[1]?.health,0);
  assert.equal(result.save.combat?.enemies?.[0]?.health,36);
  assert.equal(result.save.combat?.targetId,enemies[0].id);
});
test("all living enemies take one ordered turn per player turn in group combat",()=>{
  const started=startCombat({...fresh(),health:1000},["Bamboo Bandit","Wild Boar","River Thug"]);
  assert.equal(started.save.combat?.enemies?.length,3);
  const result=combatTurn(started.save,"guard");
  assert.equal(result.ok,true);
  assert.equal("enemyAttacks" in result?result.enemyAttacks?.length:undefined,3);
  assert.deepEqual("enemyAttacks" in result?result.enemyAttacks?.map(item=>item.enemyId).sort():[],["enemy","enemy-2","enemy-3"]);
});
test("moving away from a group provokes one opportunity attack from each adjacent enemy",()=>{
  const base=fresh();
  base.health=1000;
  const started=startCombat(base,["Bamboo Bandit","Wild Boar"]).save;
  started.combat!.enemies!.forEach(enemy=>{enemy.attack=100;enemy.distanceFt=5;enemy.reactionAvailable=true;});
  const result=moveInCombat(started,5,"away");
  assert.equal(result.ok,true);
  assert.equal("opportunityAttacks" in result?result.opportunityAttacks?.length:undefined,2);
  assert.ok(result.save.combat?.enemies?.every(enemy=>enemy.reactionAvailable===false));
  assert.ok(result.save.combat?.enemies?.every(enemy=>enemy.distanceFt===10));
});
test("legacy single-enemy encounter saves remain unchanged by group combat fields",()=>{
  const single=startCombat(fresh(),"Bamboo Bandit").save;
  assert.equal(single.combat?.enemies,undefined);
  assert.equal(restore(JSON.stringify(single))?.combat?.enemy,"Bamboo Bandit");
});

test("combat can start and persists with the character save",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;assert.equal(s.combat?.enemy,"Bamboo Bandit");assert.equal(restore(JSON.stringify(s))?.combat?.enemy,"Bamboo Bandit");});
test("combat guard absorbs one enemy strike",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;const r=combatTurn(s,"guard");assert.equal(r.save.health,s.health);assert.equal(r.save.combat?.guarding,true);});
test("combat flee ends encounter and costs stamina",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;const r=combatTurn(s,"flee");assert.equal(r.save.combat,null);assert.equal(r.save.stamina,s.stamina-10);});
test("combat rejects attack when stamina is insufficient",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;s.stamina=0;const r=combatTurn(s,"attack");assert.equal(r.ok,false);assert.equal(r.save.stamina,0);});


test("combat movement uses 30 feet per round and advancing does not provoke an opportunity attack",()=>{
  const started=startCombat(fresh(),"Bamboo Bandit").save;
  started.combat!.distanceFt=10;
  const moved=moveInCombat(started,5,"toward");
  assert.equal(moved.ok,true);
  assert.equal(moved.save.combat?.distanceFt,5);
  assert.equal(moved.save.combat?.movementRemaining,25);
  assert.equal(moved.opportunityAttack,undefined);
});
test("movement cannot close below the 5-foot melee spacing",()=>{
  const started=startCombat(fresh(),"Bamboo Bandit").save;
  const moved=moveInCombat(started,5,"toward");
  assert.equal(moved.ok,false);
  assert.equal(moved.save.combat?.distanceFt,5);
  assert.match(moved.message,/already within melee reach/i);
});
test("leaving melee reach provokes one enemy reaction per round",()=>{
  const started=startCombat(fresh(),"Bamboo Bandit").save;
  started.combat!.enemyAttack=100;
  const first=moveInCombat(started,5,"away");
  assert.equal(first.opportunityAttack?.success,true);
  assert.equal(first.save.combat?.distanceFt,10);
  assert.equal(first.save.combat?.movementRemaining,25);
  assert.equal(first.save.combat?.enemyReactionAvailable,false);
  const second=moveInCombat(first.save,5,"away");
  assert.equal(second.opportunityAttack,undefined);
  assert.equal(second.save.combat?.distanceFt,15);
  assert.equal(second.save.combat?.movementRemaining,20);
});
test("melee attacks are rejected beyond reach and become available after advancing",()=>{
  const started=startCombat(fresh(),"Bamboo Bandit").save;
  const retreated=moveInCombat(started,5,"away").save;
  assert.equal(combatTurn(retreated,"attack").ok,false);
  const advanced=moveInCombat(retreated,5,"toward").save;
  assert.equal(advanced.combat?.distanceFt,5);
  assert.equal(combatTurn(advanced,"attack").ok,true);
});
test("movement and enemy reactions refresh after the combat exchange",()=>{
  const started=startCombat(fresh(),"Bamboo Bandit").save;
  started.combat!.enemyAttack=100;
  const moved=moveInCombat(started,5,"away").save;
  assert.equal(moved.combat?.enemyReactionAvailable,false);
  const nextTurn=combatTurn(moved,"guard").save;
  assert.equal(nextTurn.combat?.movementRemaining,30);
  assert.equal(nextTurn.combat?.enemyReactionAvailable,true);
});
test("legacy encounter saves receive safe tactical movement defaults",()=>{
  const raw=JSON.parse(JSON.stringify(startCombat(fresh(),"Bamboo Bandit").save)) as {version:number;combat?:Record<string,unknown>};
  delete raw.combat?.distanceFt;
  delete raw.combat?.movementRemaining;
  delete raw.combat?.enemyReactionAvailable;
  const restored=restore(JSON.stringify(raw));
  assert.equal(restored?.combat?.distanceFt,5);
  assert.equal(restored?.combat?.movementRemaining,30);
  assert.equal(restored?.combat?.enemyReactionAvailable,true);
});

import {attemptCheck} from "./engine";
test("d20 checks are deterministic and advance the character seed",()=>{const s=fresh();const a=attemptCheck(s,"perception",12);const b=attemptCheck(s,"perception",12);assert.equal(a.roll,b.roll);assert.equal(a.total,b.total);assert.notEqual(a.save.seed,s.seed);assert.equal(a.success,a.total>=12);});
test("natural 1 and natural 20 on ability checks are resolved by the total, not automatic outcomes",()=>{const naturalOneSave={...fresh(),seed:1,strength:10};const naturalOne=attemptCheck(naturalOneSave,"strength",3);assert.equal(naturalOne.roll,1);assert.equal(naturalOne.total,3);assert.equal(naturalOne.success,true);const naturalTwentySave={...fresh(),seed:42264,strength:5};const naturalTwenty=attemptCheck(naturalTwentySave,"strength",21);assert.equal(naturalTwenty.roll,20);assert.equal(naturalTwenty.total,20);assert.equal(naturalTwenty.success,false);});

import {equipTechnique} from "./engine";
test("martial practice unlocks techniques across daily training limits",()=>{let s=fresh();for(let i=0;i<3;i++)s=action(s,{type:"train"}).save;assert.ok(s.techniques.includes("Iron Palm"));s=action(s,{type:"rest"}).save;s=action(s,{type:"rest"}).save;assert.ok(s.day>1);for(let i=0;i<3;i++)s=action(s,{type:"train"}).save;assert.ok(s.techniques.includes("Flowing Step"));});
test("only learned techniques can be equipped",()=>{const s=fresh();assert.equal(equipTechnique(s,"Iron Palm").ok,false);let trained=s;for(let i=0;i<3;i++)trained=action(trained,{type:"train"}).save;assert.equal(equipTechnique(trained,"Iron Palm").save.activeTechnique,"Iron Palm");});
test("legacy local saves receive new progression defaults",()=>{const s=fresh();const legacy:Record<string,unknown>={...s,version:1};delete legacy.techniques;delete legacy.activeTechnique;delete legacy.trainingSessions;const restored=restore(JSON.stringify(legacy));assert.deepEqual(restored?.techniques,["Basic Stance"]);assert.equal(restored?.activeTechnique,"Basic Stance");assert.equal(restored?.version,19);});

import {craftItem,consumeMedicine} from "./engine";
function encounterAfterFailedConditionSave(enemy:string){for(let seed=1;seed<=500;seed++){const encounter=startCombat({...fresh(),seed},enemy);if(encounter.initiative?.[0]!=="player")continue;let save=encounter.save;let result:ReturnType<typeof combatTurn>|null=null;for(let round=0;round<3;round++){result=combatTurn(save,"guard");save=result.save;}const check=result&&"conditionSave" in result?result.conditionSave:undefined;if(check&&!check.success)return save;}throw new Error("Could not find a deterministic failed condition save for "+enemy+".");}

test("herbal medicine can only be crafted at the market with ingredients",()=>{const s=fresh();assert.equal(craftItem(s,"healingPill").ok,false);const market={...s,place:"market" as const};const crafted=craftItem(market,"healingPill");assert.equal(crafted.save.inventory.herb,0);assert.equal(crafted.save.inventory.healingPill,1);});
test("Qi Pill crafting consumes exactly one herb and one spirit grass",()=>{const s=fresh();s.place="market";s.inventory.herb=1;s.inventory.spiritGrass=1;const crafted=craftItem(s,"qiPill");assert.equal(crafted.ok,true);assert.equal(crafted.save.inventory.herb,0);assert.equal(crafted.save.inventory.spiritGrass,0);assert.equal(crafted.save.inventory.qiPill,1);});
test("medicine restores resources and consumes one item",()=>{const s=fresh();s.inventory.healingPill=1;s.health=50;const healed=consumeMedicine(s,"healingPill");assert.equal(healed.save.health,85);assert.equal(healed.save.inventory.healingPill,0);});
test("Qi pills restore Qi but cannot exceed the cap",()=>{const s=fresh();s.inventory.qiPill=1;s.qi=90;const used=consumeMedicine(s,"qiPill");assert.equal(used.save.qi,100);assert.equal(used.save.inventory.qiPill,0);});

import {acceptQuest,claimQuest} from "./engine";
test("quest progress and rewards persist after completing martial training",()=>{let s=acceptQuest(fresh(),"disciple-training").save;for(let i=0;i<3;i++)s=action(s,{type:"train"}).save;assert.equal(s.quests["disciple-training"].progress,3);const reward=claimQuest(s,"disciple-training");assert.equal(reward.save.quests["disciple-training"].claimed,true);assert.equal(reward.save.coins,s.coins+20);assert.equal(claimQuest(reward.save,"disciple-training").ok,false);});
test("visiting Longmen Grottoes advances an accepted exploration quest",()=>{let s=acceptQuest(fresh(),"shrine-survey").save;s=action(s,{type:"travel",place:"forest"}).save;s=action(s,{type:"travel",place:"shrine"}).save;assert.equal(s.quests["shrine-survey"].progress,1);assert.equal(claimQuest(s,"shrine-survey").save.coins,s.coins+30);});
test("quest acceptance is limited to the village and market",()=>{const s={...fresh(),place:"forest" as const};assert.equal(acceptQuest(s,"herbalist-supply").ok,false);});

import {equipEquipment,purchaseEquipment} from "./engine";
test("equipment can only be bought at the market and is persisted",()=>{const s={...fresh(),place:"market" as const,coins:100};const bought=purchaseEquipment(s,"iron-sword");assert.equal(bought.save.coins,40);assert.ok(bought.save.ownedEquipment.includes("iron-sword"));assert.equal(restore(JSON.stringify(bought.save))?.ownedEquipment.includes("iron-sword"),true);});
test("owned equipment can be equipped in its correct slot",()=>{const s={...fresh(),ownedEquipment:[...fresh().ownedEquipment,"iron-sword"] as import("./engine").EquipmentId[]};const equipped=equipEquipment(s,"iron-sword");assert.equal(equipped.save.weapon,"iron-sword");assert.equal(equipEquipment(s,"iron-vest").ok,false);});
test("legacy saves receive starter equipment defaults",()=>{const s=fresh();const legacy:Record<string,unknown>={...s,version:1};delete legacy.weapon;delete legacy.armor;delete legacy.ownedEquipment;const restored=restore(JSON.stringify(legacy));assert.equal(restored?.weapon,"wooden-sword");assert.equal(restored?.armor,"traveler-vest");assert.equal(restored?.version,19);});

test("enemy archetypes have distinct combat profiles",()=>{const boar=startCombat(fresh(),"Wild Boar").save.combat;const wraith=startCombat(fresh(),"Shrine Wraith").save.combat;assert.equal(boar?.enemyMaxHealth,28);assert.equal(wraith?.enemyMaxHealth,50);assert.ok((wraith?.enemyAttack??0)>(boar?.enemyAttack??0));});

test("combat applies and expires bleeding after a failed deterministic saving throw",()=>{let s=encounterAfterFailedConditionSave("Wild Boar");assert.equal(s.combat?.playerEffects[0]?.id,"bleeding");assert.equal(s.health,97);s=combatTurn(s,"guard").save;assert.equal(s.health,94);assert.equal(s.combat?.playerEffects.length,0);});

import {ATTRIBUTE_POINT_BUDGET,createCharacter,martialPathCatalog} from "./engine";
test("character creation requires a name and exactly six valid attribute points",()=>{const attributes={strength:1,agility:1,constitution:1,perception:1,spirit:1,charisma:1};assert.equal(createCharacter({name:"",origin:"village-born",martialPath:"balanced-sword",attributes}).ok,false);assert.equal(createCharacter({name:"Tester",origin:"village-born",martialPath:"balanced-sword",attributes:{...attributes,strength:2}}).ok,false);assert.equal(Object.values(attributes).reduce((a,b)=>a+b,0),ATTRIBUTE_POINT_BUDGET);});
test("character creation applies origin modifiers and preserves the point budget",()=>{const result=createCharacter({name:"Lin",origin:"village-born",martialPath:"balanced-sword",attributes:{strength:2,agility:1,constitution:1,perception:1,spirit:1,charisma:0}});assert.equal(result.ok,true);assert.equal(result.save.strength,7);assert.equal(result.save.constitution,7);assert.equal(result.save.charisma,4);assert.equal(result.save.version,19);});
test("martial paths grant only their defined starting techniques",()=>{const iron=createCharacter({name:"Iron",origin:"sect-disciple",martialPath:"iron-body",attributes:{strength:3,agility:1,constitution:1,perception:1,spirit:0,charisma:0}}).save;const swift=createCharacter({name:"Swift",origin:"wandering-orphan",martialPath:"swift-step",attributes:{strength:1,agility:3,constitution:1,perception:1,spirit:0,charisma:0}}).save;assert.deepEqual(iron.techniques,martialPathCatalog["iron-body"].techniques);assert.equal(iron.activeTechnique,"Iron Palm");assert.equal(swift.activeTechnique,"Flowing Step");});
test("v2 saves migrate to v18 with safe character creation defaults",()=>{const old={...fresh(),version:2};delete (old as Partial<typeof old>).origin;delete (old as Partial<typeof old>).martialPath;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.origin,"wandering-orphan");assert.equal(restored?.martialPath,"balanced-sword");});

test("derived resource caps and combat modifiers follow character attributes",()=>{const s=fresh();const base=deriveStats(s);assert.equal(base.maxHealth,100);assert.equal(base.maxStamina,100);assert.equal(base.maxQi,100);assert.equal(base.attackModifier,0);assert.equal(base.defenseModifier,0);const trained={...s,strength:9,constitution:8,agility:7,spirit:6};const derived=deriveStats(trained);assert.equal(derived.maxHealth,112);assert.equal(derived.maxStamina,108);assert.equal(derived.maxQi,104);assert.equal(derived.attackModifier,2);assert.equal(derived.defenseModifier,1);assert.equal(derived.evasionModifier,1);});
test("created characters start at their derived resource maximums",()=>{const result=createCharacter({name:"Built",origin:"village-born",martialPath:"balanced-sword",attributes:{strength:2,agility:1,constitution:1,perception:1,spirit:1,charisma:0}});const derived=deriveStats(result.save);assert.equal(result.save.health,derived.maxHealth);assert.equal(result.save.stamina,derived.maxStamina);assert.equal(result.save.qi,20);});
test("rest and medicine respect derived resource caps",()=>{let s={...fresh(),constitution:8,agility:7,spirit:6,health:80,stamina:80,qi:80};const rested=action(s,{type:"rest"}).save;assert.equal(rested.health,95);assert.equal(rested.stamina,108);assert.equal(rested.qi,92);s={...rested,inventory:{...rested.inventory,healingPill:1},health:100};const healed=consumeMedicine(s,"healingPill");assert.equal(healed.save.health,112);});

import {awardSkillXp,nextSkillXp,skillCatalog} from "./engine";
test("skill XP uses a deterministic increasing level curve and caps at level ten",()=>{let s=fresh();assert.equal(nextSkillXp(1),150);assert.equal(nextSkillXp(2),200);let result=awardSkillXp(s,"swordsmanship",100);s=result.save;assert.equal(s.skills.swordsmanship.level,1);assert.equal(s.skills.swordsmanship.xp,0);result=awardSkillXp(s,"swordsmanship",250);assert.equal(result.save.skills.swordsmanship.level,2);assert.equal(result.save.skills.swordsmanship.xp,100);const capped=awardSkillXp(s,"swordsmanship",10000);assert.equal(capped.save.skills.swordsmanship.level,10);assert.equal(capped.save.skills.swordsmanship.xp,0);});
test("martial paths establish a matching starting skill",()=>{const iron=createCharacter({name:"Iron",origin:"village-born",martialPath:"iron-body",attributes:{strength:2,agility:1,constitution:1,perception:1,spirit:1,charisma:0}}).save;const swift=createCharacter({name:"Swift",origin:"village-born",martialPath:"swift-step",attributes:{strength:2,agility:1,constitution:1,perception:1,spirit:1,charisma:0}}).save;const sword=createCharacter({name:"Sword",origin:"village-born",martialPath:"balanced-sword",attributes:{strength:2,agility:1,constitution:1,perception:1,spirit:1,charisma:0}}).save;assert.equal(iron.skills.unarmed.level,1);assert.equal(swift.skills.footwork.level,1);assert.equal(sword.skills.swordsmanship.level,1);});
test("core activities award only their associated skills",()=>{let s=fresh();s=action(s,{type:"train"}).save;assert.equal(s.skills.unarmed.xp,20);assert.equal(s.skills.footwork.xp,20);s=action(s,{type:"cultivate"}).save;assert.equal(s.skills.cultivation.xp,20);const forest={...s,place:"forest" as const,seed:50000};const gathered=action(forest,{type:"gather",item:"herb"});assert.equal(gathered.save.inventory.herb,forest.inventory.herb+1);assert.equal(gathered.save.skills.herbalism.xp,20);});
test("v3 saves migrate to v18 with a complete empty skill set",()=>{const old={...fresh(),version:3};delete (old as Partial<typeof old>).skills;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.skills.swordsmanship.level,0);assert.equal(Object.keys(restored?.skills??{}).length,Object.keys(skillCatalog).length);});

test("perception skill improves matching deterministic checks",()=>{const base=fresh(),trained={...fresh(),skills:{...fresh().skills,perception:{level:2,xp:0}}};const a=attemptCheck(base,"perception",12),b=attemptCheck(trained,"perception",12);assert.equal(b.roll,a.roll);assert.equal(b.total,a.total+2);});

import {effectiveEquipment,equipmentRepairCost,repairEquipment} from "./engine";
test("fresh equipment starts at full durability and unowned equipment starts unused",()=>{const s=fresh();assert.equal(s.equipmentDurability["wooden-sword"],100);assert.equal(s.equipmentDurability["traveler-vest"],100);assert.equal(s.equipmentDurability["iron-sword"],0);});
test("combat wears the weapon on attacks and armor when an enemy strike hits",()=>{const s=startCombat({...fresh(),seed:3},"Bamboo Bandit").save;s.combat!.enemyAttack=100;const attacked=combatTurn(s,"attack").save;assert.equal(attacked.equipmentDurability["wooden-sword"],99);assert.equal(attacked.equipmentDurability["traveler-vest"],99);const guarded=startCombat({...fresh(),seed:3},"Bamboo Bandit").save;guarded.combat!.enemyAttack=100;const defended=combatTurn(guarded,"guard").save;assert.equal(defended.equipmentDurability["traveler-vest"],100);});
test("broken equipment loses its combat bonuses",()=>{const s=fresh();s.equipmentDurability["iron-sword"]=0;s.equipmentDurability["iron-vest"]=0;assert.equal(effectiveEquipment(s,"iron-sword").accuracyBonus,0);assert.equal(effectiveEquipment(s,"iron-sword").damageBonus,0);assert.equal(effectiveEquipment(s,"iron-vest").defenseBonus,0);});
test("equipment can be repaired at the market for a durability-based cost",()=>{let s={...fresh(),place:"market" as const,coins:100,equipmentDurability:{...fresh().equipmentDurability,"iron-sword":50}};assert.equal(equipmentRepairCost(s,"iron-sword"),30);assert.equal(repairEquipment({...s,place:"village"},"iron-sword").ok,false);s={...s,ownedEquipment:[...s.ownedEquipment,"iron-sword"]};const repaired=repairEquipment(s,"iron-sword");assert.equal(repaired.ok,true);assert.equal(repaired.save.equipmentDurability["iron-sword"],100);assert.equal(repaired.save.coins,70);});
test("v4 saves migrate to v18 with durability initialized for owned gear",()=>{const old={...fresh(),version:4};delete (old as Partial<typeof old>).equipmentDurability;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.equipmentDurability["wooden-sword"],100);assert.equal(restored?.equipmentDurability["traveler-vest"],100);assert.equal(restored?.equipmentDurability["iron-sword"],0);});

import {equipmentCatalog} from "./engine";
test("expanded weapons and armor expose distinct deterministic properties",()=>{assert.equal(equipmentCatalog["bamboo-spear"].accuracyBonus,2);assert.equal(equipmentCatalog["iron-staff"].damageBonus,4);assert.equal(equipmentCatalog["leather-coat"].defenseBonus,2);assert.equal(equipmentCatalog["scale-vest"].defenseBonus,5);});
test("new weapon purchases initialize durability and equip in the correct slot",()=>{const s={...fresh(),place:"market" as const,coins:200};const spear=purchaseEquipment(s,"bamboo-spear");assert.equal(spear.save.equipmentDurability["bamboo-spear"],100);assert.equal(equipEquipment(spear.save,"bamboo-spear").save.weapon,"bamboo-spear");const coat=purchaseEquipment(spear.save,"leather-coat");assert.equal(equipEquipment(coat.save,"leather-coat").save.armor,"leather-coat");});
test("spear and staff attacks advance their matching mastery skills",()=>{let spear={...fresh(),weapon:"bamboo-spear" as const,ownedEquipment:[...fresh().ownedEquipment,"bamboo-spear" as const],equipmentDurability:{...fresh().equipmentDurability,"bamboo-spear":100}};spear=combatTurn(startCombat(spear,"Bamboo Bandit").save,"attack").save as typeof spear;assert.equal(spear.skills.polearms.xp,10);let staff={...fresh(),weapon:"iron-staff" as const,ownedEquipment:[...fresh().ownedEquipment,"iron-staff" as const],equipmentDurability:{...fresh().equipmentDurability,"iron-staff":100}};staff=combatTurn(startCombat(staff,"Bamboo Bandit").save,"attack").save as typeof staff;assert.equal(staff.skills.staff.xp,10);});
test("v5 saves migrate to v18 with default polearm and staff skill entries",()=>{const old={...fresh(),version:5};delete (old.skills as Partial<typeof old.skills>).polearms;delete (old.skills as Partial<typeof old.skills>).staff;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.skills.polearms.level,0);assert.equal(restored?.skills.staff.level,0);});

import {learnManual,manualCatalog,purchaseManual} from "./engine";
test("martial manuals are sold at the market and require their skill threshold",()=>{let s:ReturnType<typeof fresh>={...fresh(),place:"market",coins:100};const purchased=purchaseManual(s,"rising-spear-manual");assert.equal(purchased.ok,true);assert.equal(purchased.save.coins,60);assert.ok(purchased.save.manuals.includes("rising-spear-manual"));assert.equal(learnManual(purchased.save,"rising-spear-manual").ok,false);s={...purchased.save,skills:{...purchased.save.skills,polearms:{level:2,xp:0}}};const learned=learnManual(s,"rising-spear-manual");assert.equal(learned.ok,true);assert.ok(learned.save.techniques.includes(manualCatalog["rising-spear-manual"].technique));});
test("manual techniques enforce weapon compatibility when equipped",()=>{const s={...fresh(),place:"market" as const,coins:100,skills:{...fresh().skills,polearms:{level:2,xp:0}}};const purchased=purchaseManual(s,"rising-spear-manual").save;const learned=learnManual(purchased,"rising-spear-manual").save;assert.equal(equipTechnique(learned,"Rising Spear").ok,false);const withSpear={...learned,ownedEquipment:[...learned.ownedEquipment,"bamboo-spear" as const],equipmentDurability:{...learned.equipmentDurability,"bamboo-spear":100}};const equippedWeapon=equipEquipment(withSpear,"bamboo-spear").save;assert.equal(equipTechnique(equippedWeapon,"Rising Spear").save.activeTechnique,"Rising Spear");assert.equal(equipEquipment(equippedWeapon,"iron-staff").ok,false);});
test("v6 saves migrate to v18 with an empty manual collection",()=>{const old={...fresh(),version:6};delete (old as Partial<typeof old>).manuals;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.deepEqual(restored?.manuals,[]);});

import {conditionCatalog} from "./engine";
test("enemy archetypes telegraph distinct saving throw abilities and conditions",()=>{const cases=[["Bamboo Bandit","exposed","dexterity"],["Outer Disciple","crippled","constitution"],["Wild Boar","bleeding","strength"],["Shrine Wraith","poison","constitution"]] as const;for(const [enemy,condition,ability] of cases){let s=startCombat(fresh(),enemy).save;let result:ReturnType<typeof combatTurn>|null=null;for(let i=0;i<3;i++){result=combatTurn(s,"guard");s=result.save;}const check=result&&"conditionSave" in result?result.conditionSave:undefined;assert.equal(check?.ability,ability);assert.equal(s.combat?.playerEffects.some(effect=>effect.id===condition),check?.success===false);} });
test("poison deals recurring damage and expires after a failed saving throw",()=>{let s=encounterAfterFailedConditionSave("Shrine Wraith");assert.equal(s.health,98);assert.equal(s.combat?.playerEffects[0]?.remaining,2);for(let i=0;i<2;i++)s=combatTurn(s,"guard").save;assert.equal(s.combat?.playerEffects.length,0);});
test("legacy bleeding effects gain default combat penalties during migration",()=>{const raw=JSON.parse(JSON.stringify(startCombat(fresh(),"Wild Boar").save)) as Record<string,unknown>;raw.version=7;raw.combat={...(raw.combat as object),playerEffects:[{id:"bleeding",remaining:2,damage:3}]};const restored=restore(JSON.stringify(raw));assert.equal(restored?.version,19);assert.equal(restored?.combat?.playerEffects[0]?.attackPenalty,conditionCatalog.bleeding.attackPenalty);assert.equal(restored?.combat?.playerEffects[0]?.defensePenalty,conditionCatalog.bleeding.defensePenalty);});

test("quest chains remain locked until their prerequisite reward is claimed",()=>{const s=fresh();assert.equal(acceptQuest(s,"herbalist-brew").ok,false);const unlocked={...s,quests:{...s.quests,"herbalist-supply":{accepted:true,progress:3,claimed:false}}};const claimed=claimQuest(unlocked,"herbalist-supply").save;assert.equal(acceptQuest(claimed,"herbalist-brew").ok,true);});
test("crafting healing pills advances the herbalist follow-up quest",()=>{const base=fresh();let s:ReturnType<typeof fresh>={...base,place:"market",inventory:{...base.inventory,herb:4},quests:{...base.quests,"herbalist-brew":{accepted:true,progress:0,claimed:false}}};s=craftItem(s,"healingPill").save;assert.equal(s.quests["herbalist-brew"].progress,1);s=craftItem(s,"healingPill").save;assert.equal(s.quests["herbalist-brew"].progress,2);});
test("outer disciple victories advance the sect follow-up quest",()=>{const base=fresh();const quested={...base,place:"sect" as const,strength:50,quests:{...base.quests,"sect-duel":{accepted:true,progress:0,claimed:false}}};const started=startCombat(quested,"Outer Disciple").save;const combat={...started,seed:50000,combat:{...started.combat!,enemyHealth:1}};const won=combatTurn(combat,"attack").save;assert.equal(won.quests["sect-duel"].progress,1);});
test("studying the shrine inscription advances its follow-up quest",()=>{const base=fresh();let s:ReturnType<typeof fresh>={...base,place:"market",quests:{...base.quests,"shrine-inscription":{accepted:true,progress:0,claimed:false}}};s=begin(s,"moon").save;s=decide(s,"moon","memorize").save;s=decide(s,"moon","study").save;assert.equal(s.quests["shrine-inscription"].progress,1);});
test("quest rewards branch according to story decisions",()=>{const base=fresh();assert.deepEqual(questReward({...base,flags:["azure-recognized"]},"sect-duel"),{coins:55,reputation:20});assert.deepEqual(questReward({...base,flags:["azure-noticed"]},"sect-duel"),{coins:35,reputation:10});assert.deepEqual(questReward({...base,flags:["studied-inscription"]},"shrine-inscription"),{coins:25,reputation:15,qi:15});assert.deepEqual(questReward({...base,flags:["copied-inscription"]},"shrine-inscription"),{coins:45,reputation:15,items:{spiritGrass:1}});});
test("claiming a branched quest applies its selected reward exactly once",()=>{const base=fresh();const ready={...base,place:"market" as const,flags:["copied-inscription"],quests:{...base.quests,"shrine-inscription":{accepted:true,progress:1,claimed:false}}};const claimed=claimQuest(ready,"shrine-inscription");assert.equal(claimed.save.inventory.spiritGrass,1);assert.equal(claimed.save.coins,75);assert.equal(claimQuest(claimed.save,"shrine-inscription").ok,false);});
test("v8 saves migrate to v18 with all quest-chain entries",()=>{const old={...fresh(),version:8};delete (old.quests as Partial<typeof old.quests>)["herbalist-brew"];delete (old.quests as Partial<typeof old.quests>)["sect-duel"];delete (old.quests as Partial<typeof old.quests>)["shrine-inscription"];const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(Object.keys(restored?.quests??{}).length,Object.keys(questDefinitions).length);});

test("restore rejects malformed and unsupported save data without fabricating a new save",()=>{assert.equal(restore("{broken json"),null);assert.equal(restore(JSON.stringify({...fresh(),version:99})),null);});

test("world clock starts in the morning and travel advances time with a deterministic location event",()=>{const s=fresh();assert.equal(s.hour,8);assert.equal(s.minute,0);assert.equal(worldPhase(s.hour),"morning");const result=action(s,{type:"travel",place:"forest"});assert.equal(result.save.hour,10);assert.equal(result.save.minute,0);assert.equal(result.save.day,1);assert.equal(result.save.worldEvents[0]?.id,"forest-morning-dew");assert.equal(result.save.inventory.herb,s.inventory.herb+1);});
test("location events trigger once per location and phase, then trigger again in a new phase",()=>{let s=action(fresh(),{type:"travel",place:"forest"}).save;assert.equal(s.worldEvents.length,1);s=action(s,{type:"gather",item:"herb"}).save;assert.equal(s.worldEvents.length,1);s=action(s,{type:"train"}).save;assert.equal(s.hour,12);assert.equal(s.minute,15);assert.equal(s.worldEvents.length,2);assert.equal(s.worldEvents[1]?.id,"forest-afternoon-tracks");assert.equal(s.perception,6);});
test("world clock rolls over midnight and preserves deterministic event history",()=>{const s={...fresh(),hour:22,minute:30};const event=advanceWorldTime(s,120);assert.equal(s.day,2);assert.equal(s.hour,0);assert.equal(s.minute,30);assert.equal(worldPhase(s.hour),"night");assert.equal(event?.id,"village-night-lanterns");assert.ok(s.flags.includes("village-night-watch"));});
test("world event selection is deterministic for identical starting states",()=>{const a=action(fresh(),{type:"travel",place:"forest"}).save,b=action(fresh(),{type:"travel",place:"forest"}).save;assert.deepEqual(a.worldEvents,b.worldEvents);assert.equal(a.seed,b.seed);});
test("v9 saves migrate to v18 with default world clock and event history",()=>{const old={...fresh(),version:9};delete (old as Partial<typeof old>).hour;delete (old as Partial<typeof old>).minute;delete (old as Partial<typeof old>).worldEvents;delete (old as Partial<typeof old>).eventKeys;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.hour,8);assert.equal(restored?.minute,0);assert.deepEqual(restored?.worldEvents,[]);assert.deepEqual(restored?.eventKeys,[]);});

test("missing Lin stays off the public roster until rescued, then returns to Willowbank",()=>{const s=fresh();const village=npcsAtLocation(s);assert.ok(village.some(person=>person.id==="herbalist"));assert.ok(village.some(person=>person.id==="grandmother"));assert.ok(!village.some(person=>person.id==="lin"));const forest={...s,place:"forest" as const};assert.ok(!npcsAtLocation(forest).some(person=>person.id==="lin"));const evening={...s,hour:18};assert.ok(npcsAtLocation(evening).some(person=>person.id==="grandmother"));assert.ok(!npcsAtLocation(evening).some(person=>person.id==="herbalist"));const rescued={...evening,flags:[...evening.flags,"lin-rescued"]};assert.ok(npcsAtLocation(rescued).some(person=>person.id==="lin"));assert.ok(!npcsAtLocation({...rescued,place:"forest"}).some(person=>person.id==="lin"));});
test("NPC conversations update affinity, trust, memory, and faction standing once per day",()=>{const first=interactWithNpc(fresh(),"herbalist","talk");assert.equal(first.ok,true);assert.equal(first.save.npcStates.herbalist.affinity,2);assert.equal(first.save.npcStates.herbalist.trust,1);assert.equal(first.save.npcStates.herbalist.mood,77);assert.equal(first.save.factionStanding.willowbank,1);assert.ok(first.save.npcStates.herbalist.memories.includes("talk:1"));assert.equal(interactWithNpc(first.save,"herbalist","talk").ok,false);const rumor=interactWithNpc(first.save,"herbalist","rumor");assert.equal(rumor.ok,true);assert.ok(rumor.save.flags.includes("heard-rumor:herbalist"));assert.equal(interactWithNpc(rumor.save,"herbalist","rumor").ok,false);});
test("NPC needs change deterministically as the world clock advances",()=>{const s=fresh();advanceWorldTime(s,240);assert.equal(s.hour,12);assert.equal(s.npcStates.herbalist.hunger,21);assert.equal(s.npcStates.herbalist.fatigue,11);assert.equal(s.npcStates.herbalist.mood,72);});
test("story relationship choices update the corresponding NPC state",()=>{const started=begin(fresh(),"herbalist").save;const result=decide(started,"herbalist","ask").save;assert.equal(result.npcStates.grandmother.affinity,5);assert.equal(result.npcStates.grandmother.trust,2);assert.equal(result.factionStanding.willowbank,1);assert.ok(result.npcStates.grandmother.memories.includes("story:herbalist:ask"));});
test("v10 saves migrate to v18 with NPC and territory defaults",()=>{const old={...fresh(),version:10};delete (old as Partial<typeof old>).npcStates;delete (old as Partial<typeof old>).factionStanding;delete (old as Partial<typeof old>).territories;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.npcStates.herbalist.affinity,0);assert.equal(restored?.npcStates.herbalist.hunger,20);assert.equal(restored?.factionStanding.willowbank,0);});

test("faction identities expose explicit alliances and rivalries",()=>{assert.ok(factionCatalog.willowbank.allies.includes("merchant-guild"));assert.ok(factionCatalog.willowbank.rivals.includes("bamboo-bandits"));assert.ok(factionCatalog["azure-sect"].rivals.includes("moon-shrine"));});
test("territory pressure evolves deterministically and shifts control at its threshold",()=>{const s=fresh();s.territories.forest.pressure=79;advanceWorldTime(s,1440);assert.equal(s.day,2);assert.equal(s.territories.forest.controller,"bamboo-bandits");assert.equal(s.territories.forest.pressure,55);assert.equal(s.territories.forest.stability,45);assert.equal(s.territories.forest.contested,true);assert.equal(s.territories.forest.lastShiftDay,2);assert.ok(s.worldEvents.some(event=>event.id==="territory-shift-forest-2"));});
test("territory restoration clamps values and rejects invalid persisted controllers",()=>{const malformed={forest:{controller:"missing",pressure:130,stability:-2,contested:false,lastShiftDay:-4}} as unknown as Parameters<typeof restoreTerritories>[0];const restored=restoreTerritories(malformed);assert.equal(restored.forest.controller,"willowbank");assert.equal(restored.forest.pressure,100);assert.equal(restored.forest.stability,0);assert.equal(restored.forest.contested,true);assert.equal(restored.forest.lastShiftDay,0);assert.deepEqual(restored.village,freshTerritories().village);});
test("v11 saves migrate to v18 with default territory ownership",()=>{const old={...fresh(),version:11};delete (old as Partial<typeof old>).territories;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.territories.forest.controller,"willowbank");assert.equal(restored?.territories.shrine.controller,"moon-shrine");});

test("the expanded world map is fully connected from Willowbank",()=>{const visited=new Set<Place>(["village"]);const queue:Place[]=["village"];while(queue.length){const current=queue.shift()!;for(const next of places[current].links){if(!visited.has(next)){visited.add(next);queue.push(next);}}}assert.deepEqual([...visited].sort(),Object.keys(places).sort());assert.equal(Object.keys(places).length,10);});
test("new regions can be reached through legal historical travel links",()=>{let save:Save={...fresh(),place:"market" as const};for(const destination of ["village","river-town","village","forest","valley","sect","mountain-pass"] as const){const result=action(save,{type:"travel",place:destination});assert.equal(result.ok,true,"route to "+destination+" must be connected");save=result.save;}assert.equal(save.place,"mountain-pass");});
test("river story remains locked until the caravan scout shares a rumor",()=>{const save={...fresh(),place:"river-town" as const};const locked=begin(save,"river-toll");assert.equal(locked.ok,false);assert.match(locked.message,/Lu Rui\x27an/);const unlocked={...save,flags:["heard-rumor:caravan-scout"]};assert.equal(begin(unlocked,"river-toll").ok,true);});
test("river story choices persist trade and faction consequences",()=>{const save={...fresh(),place:"river-town" as const,flags:["heard-rumor:caravan-scout"]};const started=begin(save,"river-toll");const investigated=decide(started.save,"river-toll","investigate");const outcome=decide(investigated.save,"river-toll","fight");assert.equal(outcome.ok,true);assert.equal(outcome.save.territories["river-town"].pressure,13);assert.equal(outcome.save.factionStanding["merchant-guild"],2);assert.ok(outcome.save.flags.includes("river-bandits-defeated"));});
test("mine and grove stories accept any qualifying inscription clue",()=>{const mine={...fresh(),place:"abandoned-mine" as const};assert.equal(begin(mine,"silent-vein").ok,false);assert.equal(begin({...mine,flags:["copied-inscription"]},"silent-vein").ok,true);const grove={...fresh(),place:"hidden-grove" as const};assert.equal(begin(grove,"hermits-promise").ok,false);assert.equal(begin({...grove,flags:["moonlight-inscription-clue"]},"hermits-promise").ok,true);});
test("v12 saves migrate to v18 with all new territories and NPC records",()=>{const old={...fresh(),version:12};delete (old.territories as Partial<typeof old.territories>)["river-town"];delete (old.territories as Partial<typeof old.territories>)["mountain-pass"];delete (old.territories as Partial<typeof old.territories>)["abandoned-mine"];delete (old.territories as Partial<typeof old.territories>)["hidden-grove"];delete (old.npcStates as Partial<typeof old.npcStates>)["caravan-scout"];delete (old.npcStates as Partial<typeof old.npcStates>)["mine-foreman"];delete (old.npcStates as Partial<typeof old.npcStates>)["grove-hermit"];const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.territories["river-town"].controller,"merchant-guild");assert.equal(restored?.territories["hidden-grove"].controller,"moon-shrine");assert.equal(restored?.npcStates["caravan-scout"].affinity,0);assert.equal(restored?.npcStates["grove-hermit"].hunger,20);});

test("v13 saves migrate to v18 with a safe cosmetic wardrobe",()=>{const old={...fresh(),version:13};delete (old as Partial<typeof old>).appearance;const restored=restore(JSON.stringify(old));assert.equal(restored?.version,19);assert.equal(restored?.appearance.equipped.outfit,"outfit-wanderer");assert.ok(restored?.appearance.unlocked.includes("outfit-scholar"));});
test("cosmetic purchases update the matching raster part without changing combat statistics",()=>{const save=fresh();save.coins=200;const before=deriveStats(save);const purchased=purchaseCosmetic(save,"outfit-azure");assert.equal(purchased.ok,true);assert.equal(purchased.save.coins,120);const equipped=equipCosmetic(purchased.save,"outfit-azure");assert.equal(equipped.ok,true);assert.equal(equipped.save.appearance.equipped.outfit,"outfit-azure");assert.equal(equipped.save.appearance.parts.outfit,"outfit-azure");assert.deepEqual(deriveStats(equipped.save),before);assert.equal(equipped.save.weapon,save.weapon);assert.equal(equipped.save.armor,save.armor);});
test("wearable cosmetics map to independent hair, headwear, accessory and weapon raster slots",()=>{let save=fresh();save.coins=1000;for(const id of ["hair-braid","accessory-straw-hat","weapon-jade"]){if(!save.appearance.unlocked.includes(id)){const purchased=purchaseCosmetic(save,id);assert.equal(purchased.ok,true);save=purchased.save;}const equipped=equipCosmetic(save,id);assert.equal(equipped.ok,true);save=equipped.save;}assert.equal(save.appearance.parts.hair,"hair-braid");assert.equal(save.appearance.parts.headwear,"headwear-hat");assert.equal(save.appearance.parts.accessory,"accessory-none");assert.equal(save.appearance.parts.weapon,"weapon-jade-sword");});
test("wardrobe rejects locked cosmetics and insufficient coin purchases",()=>{const save=fresh();assert.equal(equipCosmetic(save,"outfit-azure").ok,false);assert.equal(purchaseCosmetic(save,"outfit-azure").ok,false);assert.equal(cosmeticCatalog["outfit-azure"].slot,"outfit");});

test("modular character parts have complete defaults and reject unknown asset ids",()=>{
  const defaults=defaultCharacterParts();
  assert.equal(Object.keys(defaults).length,12);
  assert.equal(defaults.hair,"hair-topknot");
  const restored=restoreCharacterParts({...defaults,hair:"missing-hair",outfit:"outfit-charcoal"});
  assert.equal(restored.hair,defaults.hair);
  assert.equal(restored.outfit,"outfit-charcoal");
});
test("character construction is persisted and old saves receive modular defaults",()=>{
  const save=fresh();
  save.appearance.parts.hair="hair-long";
  const restored=restore(JSON.stringify(save));
  assert.equal(restored?.appearance.parts.hair,"hair-long");
  const legacy={...fresh(),version:13};
  delete (legacy.appearance as Partial<typeof legacy.appearance>).parts;
  const migrated=restore(JSON.stringify(legacy));
  assert.equal(migrated?.appearance.parts.hair,"hair-topknot");
  assert.equal(migrated?.version,19);
});


function seedForSkillCheck(
  save: ReturnType<typeof fresh>,
  skill: Parameters<typeof attemptSkillCheck>[1],
  difficultyClass: number,
  expectedSuccess: boolean,
): number {
  for (let seed = 1; seed < 10_000; seed += 1) {
    const result = attemptSkillCheck({ ...save, seed }, skill, difficultyClass);
    if (result.success === expectedSuccess) return seed;
  }
  throw new Error("Could not find a deterministic seed for the requested skill-check result.");
}

test("Missing Herbalist quest uses Survival and Athletics checks, preserves travel gates, and completes after the village aftermath", () => {
  let save = fresh();
  const started = begin(save, "herbalist");
  assert.equal(started.ok, true);
  save = started.save;

  const search = decide(save, "herbalist", "search");
  assert.equal(search.ok, true);
  save = search.save;
  assert.equal(save.progress.herbalist, "trail");
  assert.equal(decide(save, "herbalist", "careful").ok, false);

  save = action(save, { type: "travel", place: "forest" }).save;
  const trailSeed = seedForSkillCheck(save, "survival", 12, true);
  const followed = decide({ ...save, seed: trailSeed }, "herbalist", "careful");
  assert.equal(followed.ok, true);
  assert.equal(followed.success, true);
  assert.equal(followed.skill, "survival");
  assert.equal(followed.difficulty, 12);
  save = followed.save;
  assert.equal(save.progress.herbalist, "shrine");
  assert.ok(save.flags.includes("found-pouch"));
  assert.equal(decide(save, "herbalist", "rescue").ok, false);

  save = action(save, { type: "travel", place: "shrine" }).save;
  const rescueSeed = seedForSkillCheck(save, "athletics", 12, true);
  const opening = decide({ ...save, seed: rescueSeed }, "herbalist", "rescue");
  assert.equal(opening.ok, true);
  assert.equal(opening.success, true);
  save = opening.save;
  assert.equal(save.progress.herbalist, "boss");
  assert.ok(save.flags.includes("boar-king-opening"));
  assert.equal(save.flags.includes("lin-rescued"), false);

  const engage = decide(save, "herbalist", "engage");
  assert.equal(engage.ok, true);
  const encounter = startCombat(engage.save, "Iron-Tusk Boar King");
  assert.equal(encounter.ok, true);
  const bossReady = {
    ...encounter.save,
    strength: 100,
    health: 1000,
    stamina: 100,
    combat: { ...encounter.save.combat!, enemyHealth: 1 },
  };
  const victory = combatTurn(bossReady, "attack");
  assert.equal(victory.ok, true);
  save = victory.save;
  assert.equal(save.progress.herbalist, "ending-safe");
  assert.ok(save.flags.includes("boar-king-defeated"));
  assert.ok(save.flags.includes("lin-rescued"));
  assert.ok(save.npcStates.lin.memories.includes("rescued-from-iron-tusk-boar-king"));
  assert.equal(save.relations.lin, 20);
  assert.equal(decide(save, "herbalist", "close").ok, false);

  save = action(save, { type: "travel", place: "forest" }).save;
  save = action(save, { type: "travel", place: "village" }).save;
  const completed = decide(save, "herbalist", "close");
  assert.equal(completed.ok, true);
  assert.ok(completed.save.flags.includes("lin-told-truth"));
  assert.ok(completed.save.completed.includes("herbalist"));
  assert.equal(completed.save.progress.herbalist, undefined);
});

test("Missing Herbalist lost-trail failure offers a deterministic red-thread recovery route", () => {
  let save = begin(fresh(), "herbalist").save;
  save = decide(save, "herbalist", "search").save;
  save = action(save, { type: "travel", place: "forest" }).save;

  const lostTrailSeed = seedForSkillCheck(save, "survival", 12, false);
  const lostTrail = decide({ ...save, seed: lostTrailSeed }, "herbalist", "careful");
  assert.equal(lostTrail.ok, true);
  assert.equal(lostTrail.success, false);
  save = lostTrail.save;
  assert.equal(save.progress.herbalist, "trail-lost");
  assert.ok(save.flags.includes("trail-lost"));

  const redThreadSeed = seedForSkillCheck(save, "perception", 10, false);
  const failedRecovery = decide({ ...save, seed: redThreadSeed }, "herbalist", "follow-thread");
  assert.equal(failedRecovery.ok, true);
  assert.equal(failedRecovery.success, false);
  assert.equal(failedRecovery.save.progress.herbalist, "retreated");
  assert.ok(failedRecovery.save.flags.includes("thread-trail-failed"));
  assert.equal(failedRecovery.save.flags.includes("found-red-thread"), false);

  const atVillage = action(failedRecovery.save, { type: "travel", place: "village" }).save;
  const retry = decide(atVillage, "herbalist", "retry");
  assert.equal(retry.ok, true);
  assert.equal(retry.save.progress.herbalist, "start");
});

test("Missing Herbalist Medicine success consumes one herb and prepares Lin for the boss encounter", () => {
  let save = begin(fresh(), "herbalist").save;
  save = decide(save, "herbalist", "search").save;
  save = action(save, { type: "travel", place: "forest" }).save;
  const trailSeed = seedForSkillCheck(save, "survival", 12, true);
  save = decide({ ...save, seed: trailSeed }, "herbalist", "careful").save;
  save = action(save, { type: "travel", place: "shrine" }).save;

  const herbs = save.inventory.herb;
  const medicineSeed = seedForSkillCheck(save, "medicine", 10, true);
  const treated = decide({ ...save, seed: medicineSeed }, "herbalist", "treat");
  assert.equal(treated.ok, true);
  assert.equal(treated.success, true);
  assert.equal(treated.skill, "medicine");
  assert.equal(treated.save.inventory.herb, herbs - 1);
  assert.ok(treated.save.flags.includes("treated-lin"));
  assert.equal(treated.save.flags.includes("lin-rescued"), false);
  assert.equal(treated.save.progress.herbalist, "ending-treated");
});

test("Missing Herbalist failed Medicine check records an unfinished treatment before the boss encounter", () => {
  let save = begin(fresh(), "herbalist").save;
  save = decide(save, "herbalist", "search").save;
  save = action(save, { type: "travel", place: "forest" }).save;
  const trailSeed = seedForSkillCheck(save, "survival", 12, true);
  save = decide({ ...save, seed: trailSeed }, "herbalist", "careful").save;
  save = action(save, { type: "travel", place: "shrine" }).save;

  const herbs = save.inventory.herb;
  const medicineSeed = seedForSkillCheck(save, "medicine", 10, false);
  const untreated = decide({ ...save, seed: medicineSeed }, "herbalist", "treat");
  assert.equal(untreated.ok, true);
  assert.equal(untreated.success, false);
  assert.equal(untreated.save.inventory.herb, herbs - 1);
  assert.ok(untreated.save.flags.includes("lin-treatment-failed"));
  assert.equal(untreated.save.flags.includes("lin-rescued"), false);
  assert.equal(untreated.save.progress.herbalist, "ending-wounded");
});

test("Missing Herbalist failed rescue check makes the player withdraw without falsely rescuing Lin", () => {
  let save = begin(fresh(), "herbalist").save;
  save = decide(save, "herbalist", "search").save;
  save = action(save, { type: "travel", place: "forest" }).save;
  const trailSeed = seedForSkillCheck(save, "survival", 12, true);
  save = decide({ ...save, seed: trailSeed }, "herbalist", "careful").save;
  save = action(save, { type: "travel", place: "shrine" }).save;

  const rescueSeed = seedForSkillCheck(save, "athletics", 12, false);
  const failedRescue = decide({ ...save, seed: rescueSeed }, "herbalist", "rescue");
  assert.equal(failedRescue.ok, true);
  assert.equal(failedRescue.success, false);
  assert.equal(failedRescue.save.progress.herbalist, "retreated");
  assert.ok(failedRescue.save.flags.includes("boar-held-shrine"));
  assert.equal(failedRescue.save.flags.includes("lin-rescued"), false);
});


test("combat death saves restore 1 HP on a natural 20",()=>{const started=startCombat(fresh(),"Bamboo Bandit").save;const dying={...started,health:0,seed:9,combat:{...started.combat!,deathSaves:{successes:0,failures:0,status:"dying" as const}}};const result=combatTurn(dying,"death-save");assert.equal(result.ok,true);assert.equal(result.save.health,1);assert.equal(result.save.combat?.deathSaves,undefined);});
test("combat death saves track successes and stabilize after three",()=>{const started=startCombat(fresh(),"Bamboo Bandit").save;const dying={...started,health:0,seed:1,combat:{...started.combat!,deathSaves:{successes:2,failures:0,status:"dying" as const}}};const result=combatTurn(dying,"death-save");assert.equal(result.ok,true);assert.equal(result.save.combat,null);assert.ok(result.save.flags.includes("character-stabilized"));});
test("three failed combat death saves permanently end the character journey",()=>{const started=startCombat(fresh(),"Bamboo Bandit").save;const dying={...started,health:0,seed:2,combat:{...started.combat!,deathSaves:{successes:0,failures:2,status:"dying" as const}}};const result=combatTurn(dying,"death-save");assert.equal(result.ok,true);assert.equal(result.save.combat,null);assert.ok(result.save.flags.includes("character-permanently-dead"));});
test("combat rejects normal actions at zero HP until a death save is rolled",()=>{const started=startCombat(fresh(),"Bamboo Bandit").save;const dying={...started,health:0,combat:{...started.combat!,deathSaves:{successes:0,failures:0,status:"dying" as const}}};assert.equal(combatTurn(dying,"attack").ok,false);assert.equal(combatTurn(dying,"guard").ok,false);assert.equal(combatTurn(dying,"death-save").ok,true);});

test("combat attacks apply proficiency at mastery level one and expertise at level five",()=>{const base=fresh();base.skills.swordsmanship.level=1;const started=startCombat(base,"Bamboo Bandit").save;const proficient=combatTurn(started,"attack");assert.equal(proficient.attack?.modifier,2);const expert={...started,skills:{...started.skills,swordsmanship:{level:5,xp:0}}};const expertResult=combatTurn(expert,"attack");assert.equal(expertResult.attack?.modifier,4);});


test("enemy condition attacks require deterministic ability saving throws",()=>{let success:ReturnType<typeof combatTurn>|null=null;let failure:ReturnType<typeof combatTurn>|null=null;for(let seed=1;seed<200&&(!success||!failure);seed++){let save=startCombat({...fresh(),seed},"Wild Boar").save;let result:ReturnType<typeof combatTurn>|null=null;for(let round=0;round<3;round++){result=combatTurn(save,"guard");save=result.save;}const check=result&&"conditionSave" in result?result.conditionSave:undefined;if(check?.success)success=result;if(check&&!check.success)failure=result;}const successCheck=success&&"conditionSave" in success?success.conditionSave:undefined;const failureCheck=failure&&"conditionSave" in failure?failure.conditionSave:undefined;assert.equal(successCheck?.success,true);assert.equal(successCheck?.modifier,2);assert.equal(success?.save.combat?.playerEffects.some(effect=>effect.id==="bleeding"),false);assert.equal(failureCheck?.success,false);assert.equal(failure?.save.combat?.playerEffects.some(effect=>effect.id==="bleeding"),true);});

test("enemy profiles expose distinct condition save abilities and difficulty classes",()=>{assert.equal(enemyCatalog["Wild Boar"].conditionAbility,"strength");assert.equal(enemyCatalog["Shrine Wraith"].conditionAbility,"constitution");assert.equal(enemyCatalog["Bamboo Bandit"].conditionAbility,"dexterity");assert.ok(enemyCatalog["Shrine Wraith"].conditionDc>enemyCatalog["Bamboo Bandit"].conditionDc);});

test("NPC identity name and occupation disclosures are independent and save-backed",()=>{const save=fresh();assert.equal(npcIdentityKnown(save,"black-veil-envoy","name"),false);assert.equal(npcIdentityKnown(save,"black-veil-envoy","occupation"),false);save.flags.push("npc-name-known:black-veil-envoy");assert.equal(npcIdentityKnown(save,"black-veil-envoy","name"),true);assert.equal(npcIdentityKnown(save,"black-veil-envoy","occupation"),false);});
test("combat supports basic attacks, learned techniques, dodge, and item turns",()=>{const character=fresh();character.techniques=["Iron Palm"];character.activeTechnique="Iron Palm";character.inventory.healingPill=1;character.health=40;const encounter=startCombat(character,"Wild Boar").save;const basic=combatTurn(encounter,"attack");const technique=combatTurn(encounter,"technique");assert.equal(basic.ok,true);assert.equal(technique.ok,true);assert.equal(encounter.stamina-basic.save.stamina,6);assert.equal(encounter.stamina-technique.save.stamina,8);assert.equal(combatTurn(encounter,"dodge").ok,true);const item=combatTurn(encounter,"use-healing-pill");assert.equal(item.save.inventory.healingPill,0);assert.ok(item.save.health>encounter.health);});
test("combat returns the enemy D20 response including advantage state and damage dice",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;const r=combatTurn(s,"dodge");assert.equal(r.ok,true);assert.ok("enemyAttack" in r);if("enemyAttack" in r&&r.enemyAttack){assert.equal(r.enemyAttack.mode,"disadvantage");assert.equal(r.enemyAttack.dice.length,2);assert.ok(r.enemyAttack.difficulty>0);assert.ok(r.enemyAttack.damage>=0);}});
test("initiative determines who takes the first combat turn",()=>{let enemyFirst:ReturnType<typeof startCombat>|undefined;let playerFirst:ReturnType<typeof startCombat>|undefined;for(let seed=1;seed<500&&(!enemyFirst||!playerFirst);seed++){const result=startCombat({...fresh(),seed},"Bamboo Bandit");if(!result.initiative)continue;if(result.initiative[0]==="enemy")enemyFirst=result;else playerFirst=result;}assert.ok(enemyFirst);assert.ok(playerFirst);if(enemyFirst?.initiative&&"openingAttack" in enemyFirst){assert.ok(enemyFirst.openingAttack);assert.equal(enemyFirst.initiative[0],"enemy");assert.equal(enemyFirst.save.combat?.round,1);}if(playerFirst?.initiative){assert.equal(playerFirst.openingAttack,undefined);assert.equal(playerFirst.initiative[0],"player");}});

test("v15 saves migrate to v18 with a persisted living-world baseline",()=>{
  const legacy:Record<string,unknown>={...fresh(),version:15};
  delete legacy.livingWorld;
  const restored=restore(JSON.stringify(legacy));
  assert.equal(restored?.version,19);
  assert.equal(restored?.livingWorld.threats["iron-tusk-boar-king"]?.status,"active");
  assert.equal(restored?.livingWorld.lastRealTimeMs,0);
});


test("the Iron-Tusk Boar King retains its remaining vitality after a retreat", () => {
  const base = fresh();
  const world = structuredClone(base.livingWorld);
  world.actors["iron-tusk-boar-king"].health = 29;
  const prepared = {
    ...base,
    place: "shrine" as const,
    progress: { ...base.progress, herbalist: "boss" },
    flags: [...base.flags, "boar-king-spotted", "lin-at-shrine"],
    livingWorld: world,
  };
  const encounter = startCombat(prepared, "Iron-Tusk Boar King");
  assert.equal(encounter.ok, true);
  assert.equal(encounter.save.combat?.enemyHealth, 29);
  assert.equal(encounter.save.combat?.enemyMaxHealth, 68);
});

test("a defeated persistent Boar King cannot be respawned by starting another encounter", () => {
  const base = fresh();
  const world = structuredClone(base.livingWorld);
  world.actors["iron-tusk-boar-king"].status = "dead";
  world.actors["iron-tusk-boar-king"].health = 0;
  const prepared = { ...base, place: "shrine" as const, progress: { ...base.progress, herbalist: "boss" }, livingWorld: world };
  assert.equal(startCombat(prepared, "Iron-Tusk Boar King").ok, false);
});

test("the drainage passage is a real skill-gated rescue route that does not require killing the Boar King", () => {
  const base = fresh();
  const prepared = { ...base, place: "shrine" as const, progress: { ...base.progress, herbalist: "shrine" } };
  let successful: ReturnType<typeof decide> | undefined;
  for (let seed = 1; seed <= 5000 && !successful; seed += 1) {
    const attempt = decide({ ...prepared, seed }, "herbalist", "passage");
    if (attempt.ok && attempt.success) successful = attempt;
  }
  assert.ok(successful, "a deterministic D20 seed should permit a successful Survival check");
  assert.equal(successful.save.progress.herbalist, "ending-safe");
  assert.ok(successful.save.flags.includes("lin-rescued"));
  assert.ok(successful.save.flags.includes("boar-evaded"));
  assert.equal(successful.save.flags.includes("boar-king-defeated"), false);
});

test("cultivation yield is stronger at dawn and remains useful in the evening", () => {
  assert.equal(cultivationYieldForHour(5), 15);
  assert.equal(cultivationYieldForHour(12), 12);
  assert.equal(cultivationYieldForHour(18), 13);
  assert.equal(cultivationYieldForHour(25), 12);
});

test("zero-HP characters cannot start a new encounter and can retreat from a legacy locked encounter", () => {
  const stable = { ...fresh(), health: 0, flags: ["character-stabilized"] };
  assert.equal(startCombat(stable, "Bamboo Bandit").ok, false);
  const legacyLocked = { ...stable, combat: { enemy: "Bamboo Bandit", enemyHealth: 10, enemyMaxHealth: 10, enemyAttack: 8, enemyDefense: 10, guarding: false, round: 1, playerEffects: [] } };
  const escaped = combatTurn(legacyLocked, "flee");
  assert.equal(escaped.ok, true);
  assert.equal(escaped.save.combat, null);
  assert.equal(escaped.save.health, 0);
});

test("training grants attributes every third session and enforces a daily session cap", () => {
  let save = { ...fresh(), stamina: 100 };
  for (let index = 0; index < 3; index += 1) {
    const result = action(save, { type: "train" });
    assert.equal(result.ok, true);
    save = result.save;
  }
  assert.equal(save.strength, 6);
  assert.equal(save.agility, 6);
  assert.equal(save.trainingSessions, 3);
  const blocked = action(save, { type: "train" });
  assert.equal(blocked.ok, false);
  assert.match(blocked.message, /three training sessions/);
});

test("journal identifiers remain unique after the journal reaches its 200-entry cap", () => {
  let save = fresh();
  for (let index = 0; index < 205; index += 1) {
    save = attemptSkillCheck(save, "athletics", 1).save;
  }
  assert.equal(save.journal.length, 200);
  assert.equal(new Set(save.journal.map((entry) => entry.id)).size, 200);
  const restored = restore(JSON.stringify(save));
  assert.equal(restored?.journalSequence, save.journalSequence);
  const next = attemptSkillCheck(restored!, "athletics", 1).save;
  assert.equal(new Set(next.journal.map((entry) => entry.id)).size, 200);
  assert.notEqual(next.journal.at(-1)?.id, restored?.journal.at(-1)?.id);
});

test("save restore clamps invalid imported health, coins, and attributes", () => {
  const unsafe = { ...fresh(), health: 999999, coins: -500, strength: 999 };
  const restored = restore(JSON.stringify(unsafe));
  assert.ok(restored);
  assert.ok(restored.health <= deriveStats(restored).maxHealth);
  assert.equal(restored.coins, 0);
  assert.equal(restored.strength, 100);
  const permanentlyDead = { ...fresh(), flags: ["character-permanently-dead"] };
  assert.equal(action(permanentlyDead, { type: "rest" }).ok, false);
});
