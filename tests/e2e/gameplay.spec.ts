import {expect,test} from "@playwright/test";
import {fresh} from "../../src/jianghu/engine";

test("world travel, training, stories, and chronicle remain usable",async({page})=>{
  await page.goto("/");
  await page.getByLabel("Character name").fill("World Tester");
  await page.getByRole("button",{name:"Begin your journey"}).click();
  await page.getByRole("button",{name:/Whispering Bamboo Forest/}).click();
  await expect(page.getByRole("button",{name:/Misty Herb Valley/})).toBeVisible();
  await page.getByRole("button",{name:"Train martial basics"}).click();
  await expect(page.getByText(/Unarmed Combat/)).toBeVisible();
  await page.getByRole("tab",{name:"Stories"}).click();
  await expect(page.getByRole("heading",{name:"Stories of the Jianghu"})).toBeVisible();
  await page.getByRole("tab",{name:"Chronicle"}).click();
  await expect(page.getByRole("heading",{name:"Your Chronicle"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading",{name:"Whispering Bamboo Forest"})).toBeVisible();
  await expect(page.getByText("World Tester",{exact:true}).first()).toBeVisible();
});

test("initial render and primary tabs do not emit hydration errors",async({page})=>{
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{
    if(message.type()==="error"&&/hydration|did not match|server rendered/i.test(message.text()))errors.push(message.text());
  });
  await page.goto("/");
  await page.getByLabel("Character name").fill("Hydration Tester");
  await page.getByRole("button",{name:"Begin your journey"}).click();
  await page.getByRole("tab",{name:"Stories"}).click();
  await page.getByRole("tab",{name:"Chronicle"}).click();
  expect(errors).toEqual([]);
});

test("legacy browser save migrates without losing the character",async({page})=>{await page.goto("/");await page.getByLabel("Character name").fill("Legacy Wanderer");await page.getByRole("button",{name:"Begin your journey"}).click();const legacy={...fresh("Legacy Wanderer"),version:8};delete (legacy.quests as Partial<typeof legacy.quests>)["herbalist-brew"];delete (legacy.quests as Partial<typeof legacy.quests>)["sect-duel"];delete (legacy.quests as Partial<typeof legacy.quests>)["shrine-inscription"];await page.evaluate(raw=>localStorage.setItem("jianghu-local-save-v1",raw),JSON.stringify(legacy));await page.reload();await expect(page.getByText("Legacy Wanderer",{exact:true}).first()).toBeVisible();const migrated=await page.evaluate(()=>JSON.parse(localStorage.getItem("jianghu-local-save-v1")||"{}"));expect(migrated.version).toBe(9);expect(migrated.quests["herbalist-brew"]).toBeDefined();});
