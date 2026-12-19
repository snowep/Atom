import {expect,test} from "@playwright/test";
import {fresh,SAVE_KEY} from "../../src/jianghu/engine";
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
  await expect(page.getByRole("button",{name:/Misty Herb Valley/})).toBeVisible();
  await expect(page.getByText("World Tester",{exact:true}).first()).toBeVisible();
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
  await expect.poll(async()=>page.evaluate(()=>JSON.parse(localStorage.getItem("jianghu-local-save-v1")||"{}").version)).toBe(9);
});

async function openWithSave(page: import("@playwright/test").Page, save: ReturnType<typeof fresh>) {
  await page.addInitScript(
    ({ key, raw }) => localStorage.setItem(key, raw),
    { key: SAVE_KEY, raw: JSON.stringify(save) },
  );
  await page.goto("/");
}

test("quest acceptance, objective progress, and reward claiming work in the UI",async({page})=>{
  await openWithSave(page,fresh("Quest Tester"));
  await page.getByRole("button",{name:"Accept quest"}).nth(1).click();
  await page.getByRole("button",{name:"Train martial basics"}).click();
  await page.getByRole("button",{name:"Train martial basics"}).click();
  await page.getByRole("button",{name:"Train martial basics"}).click();
  await expect(page.getByRole("button",{name:"Claim reward"}).first()).toBeEnabled();
  await page.getByRole("button",{name:"Claim reward"}).first().click();
  await expect(page.getByText(/Quest completed: Discipline of the Body/)).toBeVisible();
});

test("combat encounter can be started and resolved through the battle controls",async({page})=>{
  const save={...fresh("Combat Tester"),place:"forest" as const,strength:100,constitution:100,health:480,stamina:100};
  await openWithSave(page,save);
  await page.getByRole("button",{name:"Begin encounter"}).click();
  await expect(page.getByText("Bamboo Bandit",{exact:true})).toBeVisible();
  const attack=page.getByRole("button",{name:/Attack ·/});
  for(let turn=0;turn<4;turn++){
    if(await attack.count()===0)break;
    await attack.click();
  }
  await expect(page.getByText(/Victory\. You gained 12 coins/)).toBeVisible();
  await expect(attack).toHaveCount(0);
});

test("market crafting consumes ingredients and adds crafted medicine",async({page})=>{
  const base=fresh("Herbalist Tester");
  const save={...base,place:"market" as const,inventory:{...base.inventory,herb:2,spiritGrass:1}};
  await openWithSave(page,save);
  await page.getByRole("button",{name:/Craft Healing Pill/}).click();
  await expect(page.getByText(/Healing Pill crafted/)).toBeVisible();
  await page.getByRole("button",{name:/Craft Qi Pill/}).click();
  await expect(page.getByText(/Qi Pill crafted/)).toBeVisible();
  await expect(page.getByText("Healing Pill",{exact:true})).toBeVisible();
  await expect(page.getByText("Qi Pill",{exact:true})).toBeVisible();
});
