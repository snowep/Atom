import {expect,test} from "@playwright/test";
test.beforeEach(async({request})=>{const response=await request.delete("/api/save");if(!response.ok())throw new Error("Failed to reset the local database for this browser test.");});
import {fresh} from "../../src/jianghu/engine";

test("combat encounter applies the enemy's deterministic condition",async({page})=>{
  const save={...fresh("Combat Tester"),place:"forest" as const};
  await page.addInitScript(raw=>localStorage.setItem("jianghu-local-save-v1",raw),JSON.stringify(save));
  await page.goto("/");
  await page.getByRole("button",{name:"Begin encounter"}).click();
  await expect(page.getByRole("heading",{name:/Combat · Round 1/})).toBeVisible();
  for(let i=0;i<3;i++)await page.getByRole("button",{name:"Guard"}).click();
  await expect(page.getByText("Exposed · 1 turns")).toBeVisible();
});

test("claiming a quest reward unlocks its follow-up quest",async({page})=>{
  const base=fresh("Quest Tester");
  const save={...base,quests:{...base.quests,"herbalist-supply":{accepted:true,progress:3,claimed:false}}};
  await page.addInitScript(raw=>localStorage.setItem("jianghu-local-save-v1",raw),JSON.stringify(save));
  await page.goto("/");
  await page.getByRole("button",{name:"Claim reward"}).click();
  await expect(page.getByText("Prepare Village Medicine",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Accept quest"}).first()).toBeEnabled();
  await page.getByRole("button",{name:"Accept quest"}).first().click();
  await expect(page.getByText("Prepare Village Medicine",{exact:true})).toBeVisible();
});

test("crafting medicine advances the active herbalist quest",async({page})=>{
  const base=fresh("Herbalist Helper");
  const save={...base,place:"market" as const,inventory:{...base.inventory,herb:4},quests:{...base.quests,"herbalist-brew":{accepted:true,progress:0,claimed:false}}};
  await page.addInitScript(raw=>localStorage.setItem("jianghu-local-save-v1",raw),JSON.stringify(save));
  await page.goto("/");
  const craft=page.getByRole("button",{name:"Craft Healing Pill · 2 herbs"});
  await craft.click();
  await craft.click();
  await expect(page.getByText("2/2",{exact:true})).toBeVisible();
});
