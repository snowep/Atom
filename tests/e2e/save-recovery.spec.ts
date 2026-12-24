import { resetSave } from "./helpers";
import {expect,test} from "@playwright/test";
test.beforeEach(async({request})=>{const response=await resetSave(request);if(!response.ok())throw new Error("Failed to reset the local database for this browser test.");});
import {fresh} from "../../src/jianghu/engine";
test("corrupt local save is preserved and shown in recovery UI",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("jianghu-local-save-v1","{broken json"));
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Your local save could not be read"})).toBeVisible();
  const [download]=await Promise.all([page.waitForEvent("download",{timeout:10_000}),page.getByRole("button",{name:"Download raw save backup"}).click()]);
  expect(download.suggestedFilename()).toBe("jianghu-corrupt-save-backup.json");
});
test("valid backup can replace a corrupt save",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("jianghu-local-save-v1","{broken json"));
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Your local save could not be read"})).toBeVisible();
  const backup=Buffer.from(JSON.stringify(fresh("Recovered Disciple")));
  await page.locator('input[type="file"]').setInputFiles({name:"backup.json",mimeType:"application/json",buffer:backup});
  await expect(page.getByText("Recovered Disciple",{exact:true}).first()).toBeVisible();
  await expect(page.getByRole("heading",{name:"Your local save could not be read"})).toHaveCount(0);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("jianghu-local-save-v1")||"{}"));
  expect(saved.name).toBe("Recovered Disciple");
});
