import {expect,test} from "@playwright/test";
test.beforeEach(async({request})=>{const response=await request.delete("/api/save");if(!response.ok())throw new Error("Failed to reset the local database for this browser test.");});
test("first visit creates a character and persists it across reloads",async({page})=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Create your character"})).toBeVisible();
  await page.getByLabel("Character name").fill("E2E Wanderer");
  await page.getByRole("button",{name:"Begin your journey"}).click();
  await expect(page.getByText("E2E Wanderer",{exact:true}).first()).toBeVisible();
  await expect(page.getByText("Explore the Jianghu")).toBeVisible();
  await page.reload();
  await expect(page.getByText("E2E Wanderer",{exact:true}).first()).toBeVisible();
  await expect(page.getByRole("heading",{name:"Create your character"})).toHaveCount(0);
});
test("background and martial path choices can be selected before creation",async({page})=>{
  await page.goto("/");
  await page.getByLabel("Character name").fill("Sect Initiate");
  await page.getByRole("combobox",{name:"Background"}).click();
  await page.getByRole("option",{name:"Former Sect Disciple"}).click();
  await page.getByRole("combobox",{name:"Starting martial path"}).click();
  await page.getByRole("option",{name:"Iron Body"}).click();
  await page.getByRole("button",{name:"Begin your journey"}).click();
  await expect(page.getByText("Sect Initiate",{exact:true}).first()).toBeVisible();
  await expect(page.getByText("Iron Palm",{exact:true}).first()).toBeVisible();
});
