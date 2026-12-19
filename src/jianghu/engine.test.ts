import assert from "node:assert/strict";import test from "node:test";import {action,begin,decide,fresh,restore} from "./engine";
test("fresh save starts in Willowbank",()=>{const s=fresh("Tester");assert.equal(s.name,"Tester");assert.equal(s.place,"village");});
test("save restores from serialized local data",()=>{const s=fresh();assert.equal(restore(JSON.stringify(s))?.name,s.name);assert.equal(restore("{bad"),null);});
test("travel only works along connected paths",()=>{const s=fresh();assert.equal(action(s,{type:"travel",place:"shrine"}).ok,false);assert.equal(action(s,{type:"travel",place:"forest"}).save.place,"forest");});
test("gathering is restricted by location",()=>{const s=fresh();assert.equal(action(s,{type:"gather",item:"spiritGrass"}).ok,false);});
test("cultivation breaks through at the threshold",()=>{const s=fresh();s.cultivation=96;assert.equal(action(s,{type:"cultivate"}).save.realm,"Qi Gathering");});
test("story decisions persist flags and journal entries",()=>{let s=fresh();s=begin(s,"herbalist").save;s=decide(s,"herbalist","ask").save;assert.ok(s.flags.includes("heard-woodcutter"));assert.equal(s.relations.grandmother,5);assert.equal(s.journal.length,3);});
test("stories can only begin at their starting location",()=>{assert.equal(begin(fresh(),"azure").ok,false);});