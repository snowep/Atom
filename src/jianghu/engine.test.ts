import assert from "node:assert/strict";import test from "node:test";import {action,begin,decide,fresh,restore} from "./engine";
test("fresh save starts in Willowbank",()=>{const s=fresh("Tester");assert.equal(s.name,"Tester");assert.equal(s.place,"village");});
test("save restores from serialized local data",()=>{const s=fresh();assert.equal(restore(JSON.stringify(s))?.name,s.name);assert.equal(restore("{bad"),null);});
test("travel only works along connected paths",()=>{const s=fresh();assert.equal(action(s,{type:"travel",place:"shrine"}).ok,false);assert.equal(action(s,{type:"travel",place:"forest"}).save.place,"forest");});
test("gathering is restricted by location",()=>{const s=fresh();assert.equal(action(s,{type:"gather",item:"spiritGrass"}).ok,false);});
test("cultivation breaks through at the threshold",()=>{const s=fresh();s.cultivation=96;assert.equal(action(s,{type:"cultivate"}).save.realm,"Qi Gathering");});
test("story decisions persist flags and journal entries",()=>{let s=fresh();s=begin(s,"herbalist").save;s=decide(s,"herbalist","ask").save;assert.ok(s.flags.includes("heard-woodcutter"));assert.equal(s.relations.grandmother,5);assert.equal(s.journal.length,3);});
test("stories can only begin at their starting location",()=>{assert.equal(begin(fresh(),"azure").ok,false);});
import {combatTurn,startCombat} from "./engine";
test("combat can start and persists with the character save",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;assert.equal(s.combat?.enemy,"Bamboo Bandit");assert.equal(restore(JSON.stringify(s))?.combat?.enemy,"Bamboo Bandit");});
test("combat guard absorbs one enemy strike",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;const r=combatTurn(s,"guard");assert.equal(r.save.health,s.health);assert.equal(r.save.combat?.guarding,true);});
test("combat flee ends encounter and costs stamina",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;const r=combatTurn(s,"flee");assert.equal(r.save.combat,null);assert.equal(r.save.stamina,s.stamina-10);});
test("combat rejects attack when stamina is insufficient",()=>{const s=startCombat(fresh(),"Bamboo Bandit").save;s.stamina=0;const r=combatTurn(s,"attack");assert.equal(r.ok,false);assert.equal(r.save.stamina,0);});

import {attemptCheck} from "./engine";
test("d20 checks are deterministic and advance the character seed",()=>{const s=fresh();const a=attemptCheck(s,"perception",12);const b=attemptCheck(s,"perception",12);assert.equal(a.roll,b.roll);assert.equal(a.total,b.total);assert.notEqual(a.save.seed,s.seed);assert.equal(a.success,a.total>=12||a.roll===20);});
test("natural 1 cannot pass a check and natural 20 always passes",()=>{const s=fresh();let probe=s;let naturalOne=false,naturalTwenty=false;for(let i=0;i<1000;i++){const r=attemptCheck(probe,"strength",30);if(r.roll===1){naturalOne=true;assert.equal(r.success,false);}if(r.roll===20){naturalTwenty=true;assert.equal(r.success,true);}probe=r.save;}assert.ok(naturalOne&&naturalTwenty);});

import {equipTechnique} from "./engine";
test("martial practice unlocks techniques at defined milestones",()=>{let s=fresh();for(let i=0;i<3;i++)s=action(s,{type:"train"}).save;assert.ok(s.techniques.includes("Iron Palm"));for(let i=0;i<3;i++)s=action(s,{type:"train"}).save;assert.ok(s.techniques.includes("Flowing Step"));});
test("only learned techniques can be equipped",()=>{const s=fresh();assert.equal(equipTechnique(s,"Iron Palm").ok,false);let trained=s;for(let i=0;i<3;i++)trained=action(trained,{type:"train"}).save;assert.equal(equipTechnique(trained,"Iron Palm").save.activeTechnique,"Iron Palm");});
test("legacy local saves receive new progression defaults",()=>{const s=fresh();const legacy:Record<string,unknown>={...s,version:1};delete legacy.techniques;delete legacy.activeTechnique;delete legacy.trainingSessions;const restored=restore(JSON.stringify(legacy));assert.deepEqual(restored?.techniques,["Basic Stance"]);assert.equal(restored?.activeTechnique,"Basic Stance");assert.equal(restored?.version,2);});

import {craftItem,consumeMedicine} from "./engine";
test("herbal medicine can only be crafted at the market with ingredients",()=>{const s=fresh();assert.equal(craftItem(s,"healingPill").ok,false);const market={...s,place:"market" as const};const crafted=craftItem(market,"healingPill");assert.equal(crafted.save.inventory.herb,0);assert.equal(crafted.save.inventory.healingPill,1);});
test("medicine restores resources and consumes one item",()=>{const s=fresh();s.inventory.healingPill=1;s.health=50;const healed=consumeMedicine(s,"healingPill");assert.equal(healed.save.health,85);assert.equal(healed.save.inventory.healingPill,0);});
test("Qi pills restore Qi but cannot exceed the cap",()=>{const s=fresh();s.inventory.qiPill=1;s.qi=90;const used=consumeMedicine(s,"qiPill");assert.equal(used.save.qi,100);assert.equal(used.save.inventory.qiPill,0);});

import {acceptQuest,claimQuest} from "./engine";
test("quest progress and rewards persist after completing martial training",()=>{let s=acceptQuest(fresh(),"disciple-training").save;for(let i=0;i<3;i++)s=action(s,{type:"train"}).save;assert.equal(s.quests["disciple-training"].progress,3);const reward=claimQuest(s,"disciple-training");assert.equal(reward.save.quests["disciple-training"].claimed,true);assert.equal(reward.save.coins,s.coins+20);assert.equal(claimQuest(reward.save,"disciple-training").ok,false);});
test("visiting the Moon Shrine advances an accepted exploration quest",()=>{let s=acceptQuest(fresh(),"shrine-survey").save;s=action(s,{type:"travel",place:"forest"}).save;s=action(s,{type:"travel",place:"shrine"}).save;assert.equal(s.quests["shrine-survey"].progress,1);assert.equal(claimQuest(s,"shrine-survey").save.coins,s.coins+30);});
test("quest acceptance is limited to the village and market",()=>{const s={...fresh(),place:"forest" as const};assert.equal(acceptQuest(s,"herbalist-supply").ok,false);});

import {equipEquipment,purchaseEquipment} from "./engine";
test("equipment can only be bought at the market and is persisted",()=>{const s={...fresh(),place:"market" as const,coins:100};const bought=purchaseEquipment(s,"iron-sword");assert.equal(bought.save.coins,40);assert.ok(bought.save.ownedEquipment.includes("iron-sword"));assert.equal(restore(JSON.stringify(bought.save))?.ownedEquipment.includes("iron-sword"),true);});
test("owned equipment can be equipped in its correct slot",()=>{const s={...fresh(),ownedEquipment:[...fresh().ownedEquipment,"iron-sword"] as import("./engine").EquipmentId[]};const equipped=equipEquipment(s,"iron-sword");assert.equal(equipped.save.weapon,"iron-sword");assert.equal(equipEquipment(s,"iron-vest").ok,false);});
test("legacy saves receive starter equipment defaults",()=>{const s=fresh();const legacy:Record<string,unknown>={...s,version:1};delete legacy.weapon;delete legacy.armor;delete legacy.ownedEquipment;const restored=restore(JSON.stringify(legacy));assert.equal(restored?.weapon,"wooden-sword");assert.equal(restored?.armor,"traveler-vest");assert.equal(restored?.version,2);});

test("enemy archetypes have distinct combat profiles",()=>{const boar=startCombat(fresh(),"Wild Boar").save.combat;const wraith=startCombat(fresh(),"Shrine Wraith").save.combat;assert.equal(boar?.enemyMaxHealth,28);assert.equal(wraith?.enemyMaxHealth,50);assert.ok((wraith?.enemyAttack??0)>(boar?.enemyAttack??0));});

test("combat applies and expires bleeding after a fixed number of turns",()=>{let s=startCombat(fresh(),"Bamboo Bandit").save;for(let i=0;i<3;i++)s=combatTurn(s,"guard").save;assert.equal(s.combat?.playerEffects[0]?.id,"bleeding");assert.equal(s.health,97);s=combatTurn(s,"guard").save;assert.equal(s.health,94);assert.equal(s.combat?.playerEffects.length,0);});
