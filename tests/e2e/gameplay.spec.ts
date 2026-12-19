import {expect,test} from "@playwright/test";
test.beforeEach(async({request})=>{const response=await request.delete("/api/save");if(!response.ok())throw new Error("Failed to reset the local database for this browser test.");});
import {fresh,SAVE_KEY} from "../../src/jianghu/engine";
test("world travel, training, stories, and chronicle remain usable",async({page})=>{
  await page.goto("/");
  await page.getByLabel("Character name").fill("World Tester");
  await page.getByRole("button",{name:"Begin your journey"}).click();
  await page.getByRole("button",{name:/Whispering Bamboo Forest/}).click();
  await expect(page.getByRole("img",{name:"Illustrated scene of Whispering Bamboo"})).toBeVisible();
  await expect(page.getByRole("button",{name:/Misty Herb Valley/})).toBeVisible();
  await page.getByRole("button",{name:"Train martial basics"}).click();
  await expect(page.getByText(/Unarmed Combat/)).toBeVisible();
  await page.getByRole("tab",{name:"Stories"}).click();
  await expect(page.getByRole("heading",{name:"Stories of the Jianghu"})).toBeVisible();
  await page.getByRole("tab",{name:"Chronicle"}).click();
  await expect(page.getByRole("heading",{name:"Your Chronicle"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button",{name:/Misty Herb Valley/})).toBeVisible();
  await expect(page.getByText("World Tester",{exact:true}).first()).toBeVisible();
});
test("wardrobe displays cosmetic identity and emote controls",async({page})=>{
  const save={...fresh("Wardrobe Tester"),place:"market" as const,coins:500};
  await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE_KEY,raw:JSON.stringify(save)});
  await page.goto("/");
  await page.getByRole("tab",{name:"Wardrobe"}).click();
  await expect(page.getByRole("heading",{name:"Wardrobe & identity"})).toBeVisible();
  await expect(page.getByRole("img",{name:"Portrait of Wardrobe Tester, Wandering Disciple"})).toBeVisible();
  await expect(page.getByText("Road-Worn Traveler",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Bow"})).toBeVisible();
});
test("atlas, quest journal, and social views are reachable",async({page})=>{
  const save=fresh("Tabletop Tester");
  await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE_KEY,raw:JSON.stringify(save)});
  await page.goto("/");
  await page.getByRole("tab",{name:"Map"}).click();
  await expect(page.getByRole("heading",{name:"Jianghu atlas"})).toBeVisible();
  await page.getByRole("tab",{name:"Quests"}).click();
  await expect(page.getByRole("heading",{name:"Quest journal"})).toBeVisible();
  await page.getByRole("tab",{name:"People"}).click();
  await expect(page.getByRole("heading",{name:"People of the Jianghu"})).toBeVisible();
  await expect(page.getByText("Mei the Herbalist",{exact:true})).toBeVisible();
});
test("mobile tabletop navigation and portrait stay within the viewport",async({page})=>{
  await page.setViewportSize({width:375,height:812});
  const save=fresh("Mobile Tester");
  await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE_KEY,raw:JSON.stringify(save)});
  await page.goto("/");
  const mapTab=page.getByRole("tab",{name:"Map"});
  await mapTab.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading",{name:"Jianghu atlas"})).toBeVisible();
  const views=[["World","Explore the Jianghu"],["Stories","Stories of the Jianghu"],["Quests","Quest journal"],["People","People of the Jianghu"],["Chronicle","Your Chronicle"],["Wardrobe","Wardrobe & identity"]] as const;
  for(const [tab,heading] of views){
    await page.getByRole("tab",{name:tab}).click();
    await expect(page.getByRole("heading",{name:heading})).toBeVisible();
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  }
  await expect(page.getByRole("img",{name:"Portrait of Mobile Tester, Wandering Disciple"})).toBeVisible();
  await page.setViewportSize({width:1440,height:900});
  for(const [tab,heading] of views){
    await page.getByRole("tab",{name:tab}).click();
    await expect(page.getByRole("heading",{name:heading})).toBeVisible();
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  }
});
test("initial render and primary tabs do not emit hydration errors",async({page})=>{
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{if(message.type()==="error"&&/hydration|did not match|server rendered/i.test(message.text()))errors.push(message.text());});
  await page.goto("/");
  await page.getByLabel("Character name").fill("Hydration Tester");
  await page.getByRole("button",{name:"Begin your journey"}).click();
  await page.getByRole("tab",{name:"Stories"}).click();
  await page.getByRole("tab",{name:"Chronicle"}).click();
  expect(errors).toEqual([]);
});
test("legacy browser save migrates without losing the character",async({page})=>{
  await page.goto("/");
  await page.getByLabel("Character name").fill("Legacy Wanderer");
  await page.getByRole("button",{name:"Begin your journey"}).click();
  const legacy={...fresh("Legacy Wanderer"),version:8};
  delete (legacy.quests as Partial<typeof legacy.quests>)["herbalist-brew"];
  delete (legacy.quests as Partial<typeof legacy.quests>)["sect-duel"];
  delete (legacy.quests as Partial<typeof legacy.quests>)["shrine-inscription"];
  await page.evaluate(raw=>localStorage.setItem("jianghu-local-save-v1",raw),JSON.stringify(legacy));
  await page.reload();
  await expect(page.getByText("Legacy Wanderer",{exact:true}).first()).toBeVisible();
  await expect.poll(async()=>page.evaluate(()=>JSON.parse(localStorage.getItem("jianghu-local-save-v1")||"{}").version)).toBe(14);
});
