import {expect,test} from "@playwright/test";
import { beginJourney } from "./helpers";
test.beforeEach(async({request})=>{const response=await request.delete("/api/save");if(!response.ok())throw new Error("Failed to reset the local database for this browser test.");});
test("scheduled NPCs can be met, spoken with, and asked for rumors",async({page})=>{
  await page.goto("/");
  await page.getByLabel("Character name").fill("Jianghu Social Tester");
  await beginJourney(page);
  await expect(page.getByText("Mei the Herbalist",{exact:true})).toBeVisible();
  await expect(page.getByText("Lin's Grandmother",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Talk"}).first().click();
  await expect(page.getByText("Affinity 2 · Trust 1 · Mood 77",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Ask rumor"}).first().click();
  await expect(page.getByText("Affinity 3 · Trust 1 · Mood 77",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:/Whispering Bamboo Forest/}).click();
  await expect(page.getByText("Lin",{exact:true})).toBeVisible();
  await expect(page.getByText("Mei the Herbalist",{exact:true})).toHaveCount(0);
});
