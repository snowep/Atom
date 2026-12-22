import {expect,test} from "@playwright/test";
import { beginJourney } from "./helpers";
import { fresh, SAVE_KEY } from "../../src/jianghu/engine";
test.beforeEach(async({request})=>{const response=await request.delete("/api/save");if(!response.ok())throw new Error("Failed to reset the local database for this browser test.");});
test("scheduled NPCs can be met, spoken with, and asked for rumors",async({page})=>{
  await page.goto("/");
  await page.getByLabel("Character name").fill("Jianghu Social Tester");
  await beginJourney(page);
  await expect(page.getByText("Mei Qinglan",{exact:true}).first()).toBeVisible();
  await expect(page.getByText("Lin Yueqin",{exact:true}).first()).toBeVisible();
  await page.getByRole("button",{name:"Talk"}).first().click();
  const dialogue = page.getByRole("status");
  await expect(dialogue).toBeVisible();
  await expect(dialogue).toContainText("Conversation");
  await expect(dialogue).toContainText("Mei Qinglan");
  await expect(dialogue).toContainText("Village healer");
  await page.getByRole("button",{name:"Ask for a rumour"}).first().click();
  await expect(dialogue).toContainText("Local rumour");
  await expect(dialogue).toContainText("Mei Qinglan");
  await page.getByRole("button",{name:/Whispering Bamboo Forest/}).click();
  await expect(page.getByText("Lin Zhaoyu",{exact:true})).toHaveCount(0);
  await expect(page.getByText("Lin Yueqin",{exact:true})).toBeVisible();
  await expect(page.getByText("Mei Qinglan",{exact:true})).toHaveCount(0);
});

test("undiscovered NPC cards conceal the name and show the occupation beneath it",async({page})=>{
  const save={...fresh("NPC Identity Tester"),place:"hidden-grove" as const,hour:8,minute:0};
  await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE_KEY,raw:JSON.stringify(save)});
  await page.goto("/");
  await expect(page.getByText("Unknown traveler",{exact:true}).first()).toBeVisible();
  await expect(page.getByText("Reclusive cultivator",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Learn name · Persuasion"})).toBeVisible();
});
