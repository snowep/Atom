import {expect,test} from "@playwright/test";
import { openNavigation } from "./helpers";
test.beforeEach(async({request})=>{const response=await request.delete("/api/save");if(!response.ok())throw new Error("Failed to reset the local database for this browser test.");});

async function completeDefaultCreation(page: import("@playwright/test").Page) {
  for (let index = 0; index < 6; index += 1) {
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page.getByRole("button", { name: "Begin your journey" }).click();
}

test("first visit creates a character and persists it across reloads",async({page})=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"A life before the Jianghu"})).toBeVisible();
  await page.getByLabel("Character name").fill("E2E Wanderer");
  await completeDefaultCreation(page);
  await expect(page.getByText("E2E Wanderer",{exact:true}).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kaifeng (Dongjing / Bianjing)", level: 1 })).toBeVisible();
  await page.reload();
  await expect(page.getByText("E2E Wanderer",{exact:true}).first()).toBeVisible();
  await expect(page.getByRole("heading",{name:"A life before the Jianghu"})).toHaveCount(0);
});

test("background and martial path choices can be selected before creation",async({page})=>{
  await page.goto("/");
  await page.getByLabel("Character name").fill("Sect Initiate");
  await page.getByRole("button",{name:"Continue"}).click();
  await page.getByText("Former Sect Disciple",{exact:true}).click();
  await page.getByRole("button",{name:"Continue"}).click();
  await page.getByText("Iron Body",{exact:true}).click();
  await page.getByRole("button",{name:"Continue"}).click();
  await expect(page.getByText("Starting class")).toBeVisible();
  await page.getByRole("button",{name:"Continue"}).click();
  await page.getByText("Shaolin Monastery · Dengfeng",{exact:true}).first().click();
  await page.getByRole("button",{name:"Continue"}).click();
  await page.getByRole("button",{name:"Continue"}).click();
  await expect(page.getByText("Iron Body",{exact:true}).first()).toBeVisible();
  await expect(page.getByText("Shaolin Monastery · Dengfeng",{exact:true}).first()).toBeVisible();
  await page.getByRole("button",{name:"Begin your journey"}).click();
  await expect(page.getByText("Sect Initiate",{exact:true}).first()).toBeVisible();
  await openNavigation(page);
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByText("Iron Palm",{exact:true}).first()).toBeVisible();
});
